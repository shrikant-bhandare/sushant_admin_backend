const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

/**
 * WhatsApp Service for Sushant Computerized Mobile Repaire Center Admin System
 * 
 * Features:
 * - Automated WhatsApp messaging for notifications
 * - QR code authentication
 * - Message templates for different notification types
 * - Status tracking and logging
 * - Integration with existing notification system
 */
class WhatsAppService {
    constructor() {
        this.client = null;
        this.isReady = false;
        this.isInitializing = false;
        this.messageQueue = [];
        this.retryAttempts = 3;
        this.sessionPath = path.join(__dirname, '../../.wwebjs_auth');
        this.currentQRCode = null; // Store current QR code
        this.qrCodeDataURL = null; // Store QR code as data URL for frontend
        this.receivedMessages = []; // Store received messages
        this.sentMessages = []; // Store sent messages
        this.contacts = new Map(); // Store contact information
        this.connectionState = 'DISCONNECTED'; // Track connection state
        this.autoReconnect = true; // Enable auto-reconnect
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 30000; // 30 seconds
        this.keepAliveInterval = null;
        this.lastActivity = Date.now();
        
        // Message templates for different notification types
        this.messageTemplates = {
            sale_order_created: (data) => `🛒 *New Sale Order Created*\n\nOrder ID: ${data.orderId}\nCustomer: ${data.customerName}\nTotal: $${data.total}\nStatus: ${data.status}\n\nPlease process this order promptly.`,
            
            task_assigned_notification: (data) => `🔧 *New Task Assigned*\n\nTask: ${data.taskTitle}\nTicket ID: ${data.ticketId}\nPriority: ${data.priority}\nDue Date: ${data.dueDate}\n\nPlease check your dashboard for details.`,
            
            diagnostic_completed_notification: (data) => `🔍 *Diagnostic Report Ready*\n\nTicket ID: ${data.ticketId}\nDevice: ${data.deviceType}\nIssues Found: ${data.issuesCount}\nEstimated Cost: $${data.estimatedCost}\n\nReport is ready for review.`,
            
            part_request_approved_notification: (data) => `✅ *Part Request Approved*\n\nPart: ${data.partName}\nQuantity: ${data.quantity}\nRequest ID: ${data.requestId}\n\nYou can now proceed with the repair.`,
            
            inventory_update_notification: (data) => `📦 *Inventory Update*\n\nItem: ${data.itemName}\nNew Stock: ${data.newQuantity}\nStatus: ${data.status}\n\nInventory levels have been updated.`,
            
            ticket_updated: (data) => `🎫 *Ticket Status Update*\n\nTicket ID: ${data.ticketId}\nNew Status: ${data.newStatus}\nUpdated By: ${data.updatedBy}\n\nCheck the system for complete details.`,
            
            system_alert: (data) => `⚠️ *System Alert*\n\n${data.alertMessage}\nSeverity: ${data.severity}\nTime: ${data.timestamp}\n\nImmediate attention may be required.`,
            
            general: (data) => `📢 *Notification*\n\n${data.message || 'No message content'}\n\nFrom: Sushant Computerized Mobile Repaire Center Admin System`
        };
    }

    /**
     * Check if session exists and auto-initialize
     */
    async startAutoInitialization() {
        try {
            // Check if session folder exists
            if (fs.existsSync(this.sessionPath)) {
                console.log('📱 Existing WhatsApp session found, auto-initializing...');
                
                // Wait a bit for the server to fully start
                setTimeout(async () => {
                    try {
                        // Try multiple initialization methods with progressive fallback
                        await this.initializeWithFallback();
                        console.log('✅ WhatsApp auto-initialization completed');
                    } catch (error) {
                        console.log('⚠️ Auto-initialization failed:', error.message);
                        console.log('💡 You can manually initialize from the admin panel');
                    }
                }, 3000); // Reduced wait time to 3 seconds
            } else {
                console.log('📱 No existing WhatsApp session found');
                console.log('💡 Please scan QR code from admin panel to connect');
            }
        } catch (error) {
            console.log('⚠️ Error checking for existing session:', error.message);
        }
    }

    /**
     * Initialize with progressive fallback methods
     */
    async initializeWithFallback() {
        const methods = [
            { name: 'Enhanced', method: () => this.initialize() },
            { name: 'Simple', method: () => this.initializeSimple() },
            { name: 'Minimal', method: () => this.initializeMinimal() },
            { name: 'Compatibility', method: () => this.initializeCompatibility() }
        ];

        for (const { name, method } of methods) {
            try {
                console.log(`🔄 Trying ${name} initialization...`);
                await method();
                console.log(`✅ ${name} initialization successful!`);
                return;
            } catch (error) {
                console.log(`❌ ${name} initialization failed:`, error.message);
                
                // Reset state for next attempt
                this.isInitializing = false;
                this.isReady = false;
                if (this.client) {
                    try {
                        await this.client.destroy();
                    } catch (e) {
                        console.log('⚠️ Error destroying client:', e.message);
                    }
                    this.client = null;
                }
                
                // Wait before trying next method
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }
        
        console.log('❌ All initialization methods failed. Manual intervention required.');
        throw new Error('All initialization methods failed');
    }

    /**
     * Start keep-alive monitoring and auto-reconnect
     */
    startKeepAlive() {
        // Clear any existing interval
        if (this.keepAliveInterval) {
            clearInterval(this.keepAliveInterval);
        }

        this.keepAliveInterval = setInterval(async () => {
            try {
                if (this.isReady && this.client) {
                    // Check if client is still responsive
                    const state = await this.client.getState();
                    this.lastActivity = Date.now();
                    
                    if (state !== 'CONNECTED') {
                        console.log('⚠️ WhatsApp connection lost, attempting reconnect...');
                        this.connectionState = 'RECONNECTING';
                        await this.handleReconnect();
                    }
                }
            } catch (error) {
                console.log('⚠️ Keep-alive check failed:', error.message);
                if (this.autoReconnect) {
                    await this.handleReconnect();
                }
            }
        }, 60000); // Check every 60 seconds
    }

    /**
     * Handle reconnection logic
     */
    async handleReconnect() {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.log('❌ Max reconnection attempts reached');
            this.connectionState = 'FAILED';
            return;
        }

        this.reconnectAttempts++;
        this.connectionState = 'RECONNECTING';
        
        console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

        try {
            // Destroy current client
            if (this.client) {
                await this.client.destroy();
            }
            
            this.isReady = false;
            this.isInitializing = false;
            this.client = null;

            // Wait before reconnecting
            await new Promise(resolve => setTimeout(resolve, this.reconnectDelay));

            // Try to reinitialize
            await this.initialize();
            
            if (this.isReady) {
                console.log('✅ Reconnection successful!');
                this.reconnectAttempts = 0; // Reset counter on success
                this.connectionState = 'CONNECTED';
            }
        } catch (error) {
            console.log(`❌ Reconnection attempt ${this.reconnectAttempts} failed:`, error.message);
            
            // Exponential backoff
            this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, 300000); // Max 5 minutes
            
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
                console.log(`⏳ Waiting ${this.reconnectDelay/1000} seconds before next attempt...`);
                setTimeout(() => this.handleReconnect(), this.reconnectDelay);
            }
        }
    }

    /**
     * Get connection status
     */
    getConnectionStatus() {
        return {
            isReady: this.isReady,
            isInitializing: this.isInitializing,
            connectionState: this.connectionState,
            reconnectAttempts: this.reconnectAttempts,
            lastActivity: this.lastActivity,
            autoReconnect: this.autoReconnect,
            sessionExists: fs.existsSync(this.sessionPath)
        };
    }

    /**
     * Initialize WhatsApp client
     */
    async initialize() {
        if (this.isInitializing || this.isReady) {
            console.log('WhatsApp service already initialized or initializing...');
            return;
        }

        this.isInitializing = true;
        console.log('🚀 Initializing WhatsApp Service...');

        try {
            // Clear any existing client
            if (this.client) {
                try {
                    await this.client.destroy();
                } catch (e) {
                    console.log('⚠️ Error destroying previous client:', e.message);
                }
                this.client = null;
            }

            this.client = new Client({
                authStrategy: new LocalAuth({
                    clientId: 'iphone-fixer-admin',
                    dataPath: this.sessionPath
                }),
                puppeteer: {
                    headless: true,
                    args: [
                        '--no-sandbox',
                        '--disable-setuid-sandbox',
                        '--disable-dev-shm-usage',
                        '--disable-accelerated-2d-canvas',
                        '--no-first-run',
                        '--no-zygote',
                        '--single-process',
                        '--disable-gpu',
                        '--disable-web-security',
                        '--disable-features=VizDisplayCompositor',
                        '--disable-background-timer-throttling',
                        '--disable-backgrounding-occluded-windows',
                        '--disable-renderer-backgrounding',
                        '--disable-ipc-flooding-protection',
                        '--force-color-profile=srgb',
                        '--disable-extensions',
                        '--disable-plugins',
                        '--disable-sync',
                        '--metrics-recording-only',
                        '--no-default-browser-check',
                        '--no-experiments',
                        '--password-store=basic',
                        '--use-mock-keychain',
                        '--disable-component-extensions-with-background-pages',
                        '--disable-default-apps',
                        '--mute-audio',
                        '--disable-client-side-phishing-detection'
                    ],
                    timeout: 90000, // Increased timeout
                    handleSIGINT: false,
                    handleSIGTERM: false,
                    handleSIGHUP: false,
                    ignoreDefaultArgs: ['--enable-automation']
                },
                webVersionCache: {
                    type: 'remote',
                    remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
                }
            });

            console.log('🔧 WhatsApp client configured with enhanced settings');

            this.setupEventHandlers();
            
            console.log('⏳ Starting WhatsApp client initialization...');
            
            // Initialize with extended timeout and better error handling
            const initPromise = this.client.initialize();
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => {
                    reject(new Error('WhatsApp initialization timed out after 60 seconds. Trying fallback methods...'));
                }, 60000); // Reduced from 90 to 60 seconds
            });
            
            await Promise.race([initPromise, timeoutPromise]);
            
            console.log('✅ WhatsApp client initialization completed successfully');

        } catch (error) {
            console.error('❌ Failed to initialize WhatsApp service:', error);
            this.isInitializing = false;
            this.client = null;
            
            // Enhanced error handling with specific solutions
            let shouldRetry = false;
            if (error.message.includes('timeout') || error.message.includes('timed out')) {
                console.log('💡 Timeout Solutions:');
                console.log('   1. Check your internet connection');
                console.log('   2. Try using Force Initialize to clear session');
                console.log('   3. Restart the server if the issue persists');
                shouldRetry = true;
            } else if (error.message.includes('Execution context was destroyed') || 
                       error.message.includes('Protocol error')) {
                console.log('� Browser Context Solutions:');
                console.log('   1. Use Force Initialize to clear session and restart');
                console.log('   2. Check if Chrome/Chromium is properly installed');
                shouldRetry = true;
            }
            
            // Auto-retry for certain errors
            if (shouldRetry && !error.message.includes('Force')) {
                console.log('🔄 Will retry initialization in 15 seconds...');
                setTimeout(() => {
                    console.log('🔄 Retrying WhatsApp initialization...');
                    this.initialize().catch(err => {
                        console.error('❌ Retry also failed:', err.message);
                    });
                }, 15000);
            }
            
            throw error;
        }
    }

    /**
     * Simple initialization with minimal options (fallback method)
     */
    async initializeSimple() {
        if (this.isInitializing || this.isReady) {
            console.log('WhatsApp service already initialized or initializing...');
            return;
        }

        this.isInitializing = true;
        console.log('🚀 Initializing WhatsApp Service (Simple Mode)...');

        try {
            // Clear any existing client
            if (this.client) {
                try {
                    await this.client.destroy();
                } catch (e) {
                    console.log('⚠️ Error destroying previous client:', e.message);
                }
                this.client = null;
            }

            // Minimal configuration for better compatibility
            this.client = new Client({
                authStrategy: new LocalAuth({
                    clientId: 'iphone-fixer-admin-simple',
                    dataPath: this.sessionPath
                }),
                puppeteer: {
                    headless: true,
                    args: [
                        '--no-sandbox',
                        '--disable-setuid-sandbox',
                        '--disable-dev-shm-usage',
                        '--disable-gpu'
                    ],
                    timeout: 60000 // Reduced timeout
                }
            });

            console.log('🔧 WhatsApp client configured in simple mode');
            this.setupEventHandlers();
            
            console.log('⏳ Starting simple WhatsApp client initialization...');
            
            // Initialize with timeout
            const initPromise = this.client.initialize();
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => {
                    reject(new Error('Simple initialization timed out after 60 seconds'));
                }, 60000);
            });
            
            await Promise.race([initPromise, timeoutPromise]);
            console.log('✅ WhatsApp simple initialization completed successfully');

        } catch (error) {
            console.error('❌ Failed to initialize WhatsApp service (simple mode):', error);
            this.isInitializing = false;
            this.client = null;
            throw error;
        }
    }

    /**
     * Minimal initialization (ultra-lightweight)
     */
    async initializeMinimal() {
        if (this.isInitializing || this.isReady) {
            console.log('WhatsApp service already initialized or initializing...');
            return;
        }

        this.isInitializing = true;
        console.log('🚀 Initializing WhatsApp Service (Minimal Mode)...');

        try {
            // Clear any existing client
            if (this.client) {
                try {
                    await this.client.destroy();
                } catch (e) {
                    console.log('⚠️ Error destroying previous client:', e.message);
                }
                this.client = null;
            }

            // Ultra-minimal configuration
            this.client = new Client({
                authStrategy: new LocalAuth({
                    clientId: 'iphone-fixer-minimal'
                }),
                puppeteer: {
                    headless: true,
                    args: ['--no-sandbox', '--disable-setuid-sandbox'],
                    timeout: 45000
                }
            });

            console.log('🔧 WhatsApp client configured in minimal mode');
            this.setupEventHandlers();
            
            console.log('⏳ Starting minimal WhatsApp client initialization...');
            
            // Initialize with shorter timeout
            const initPromise = this.client.initialize();
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => {
                    reject(new Error('Minimal initialization timed out after 45 seconds'));
                }, 45000);
            });
            
            await Promise.race([initPromise, timeoutPromise]);
            console.log('✅ WhatsApp minimal initialization completed successfully');

        } catch (error) {
            console.error('❌ Failed to initialize WhatsApp service (minimal mode):', error);
            this.isInitializing = false;
            this.client = null;
            throw error;
        }
    }

    /**
     * Compatibility initialization (for problematic environments)
     */
    async initializeCompatibility() {
        if (this.isInitializing || this.isReady) {
            console.log('WhatsApp service already initialized or initializing...');
            return;
        }

        this.isInitializing = true;
        console.log('🚀 Initializing WhatsApp Service (Compatibility Mode)...');

        try {
            // Clear any existing client
            if (this.client) {
                try {
                    await this.client.destroy();
                } catch (e) {
                    console.log('⚠️ Error destroying previous client:', e.message);
                }
                this.client = null;
            }

            // Compatibility configuration for problematic environments
            this.client = new Client({
                authStrategy: new LocalAuth({
                    clientId: 'iphone-fixer-compat'
                }),
                puppeteer: {
                    headless: true,
                    args: [
                        '--no-sandbox',
                        '--disable-setuid-sandbox',
                        '--disable-dev-shm-usage',
                        '--disable-gpu',
                        '--disable-web-security',
                        '--disable-features=VizDisplayCompositor',
                        '--single-process'
                    ],
                    timeout: 30000 // Very short timeout
                },
                webVersionCache: {
                    type: 'none' // Disable web version cache
                }
            });

            console.log('🔧 WhatsApp client configured in compatibility mode');
            this.setupEventHandlers();
            
            console.log('⏳ Starting compatibility WhatsApp client initialization...');
            
            // Initialize with very short timeout
            const initPromise = this.client.initialize();
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => {
                    reject(new Error('Compatibility initialization timed out after 30 seconds'));
                }, 30000);
            });
            
            await Promise.race([initPromise, timeoutPromise]);
            console.log('✅ WhatsApp compatibility initialization completed successfully');

        } catch (error) {
            console.error('❌ Failed to initialize WhatsApp service (compatibility mode):', error);
            this.isInitializing = false;
            this.client = null;
            throw error;
        }
    }

    /**
     * Setup event handlers for WhatsApp client
     */
    setupEventHandlers() {
        // QR Code generation
        this.client.on('qr', async (qr) => {
            console.log('📱 WhatsApp QR Code generated');
            this.currentQRCode = qr;
            
            // Generate QR code for terminal display
            qrcode.generate(qr, { small: true });
            console.log('📲 Scan this QR code with WhatsApp on your phone');
            
            try {
                // Generate QR code data URL for frontend
                this.qrCodeDataURL = await QRCode.toDataURL(qr, {
                    errorCorrectionLevel: 'M',
                    type: 'image/png',
                    quality: 0.92,
                    margin: 1,
                    color: {
                        dark: '#000000',
                        light: '#FFFFFF'
                    },
                    width: 256
                });
                console.log('✅ QR Code data URL generated for admin dashboard');
            } catch (error) {
                console.error('❌ Error generating QR code data URL:', error);
            }
        });

        // Authentication success
        this.client.on('authenticated', () => {
            console.log('✅ WhatsApp authenticated successfully!');
            this.currentQRCode = null;
            this.qrCodeDataURL = null;
        });

        // Authentication failure
        this.client.on('auth_failure', (msg) => {
            console.error('❌ WhatsApp authentication failed:', msg);
            this.isReady = false;
            this.isInitializing = false;
            this.currentQRCode = null;
            this.qrCodeDataURL = null;
        });

        // Client ready
        this.client.on('ready', () => {
            console.log('🎉 WhatsApp Client is ready!');
            this.isReady = true;
            this.isInitializing = false;
            this.connectionState = 'CONNECTED';
            this.reconnectAttempts = 0; // Reset reconnect counter
            this.reconnectDelay = 30000; // Reset delay
            this.currentQRCode = null;
            this.qrCodeDataURL = null;
            
            // Start keep-alive monitoring
            this.startKeepAlive();
            
            // Process queued messages
            this.processMessageQueue();
            
            console.log('✅ WhatsApp is now persistently connected and monitored');
        });

        // Disconnection
        this.client.on('disconnected', (reason) => {
            console.log('🔌 WhatsApp Client was logged out:', reason);
            this.isReady = false;
            this.isInitializing = false;
            this.connectionState = 'DISCONNECTED';
            
            // Clear keep-alive interval
            if (this.keepAliveInterval) {
                clearInterval(this.keepAliveInterval);
                this.keepAliveInterval = null;
            }
            
            // Clear client reference
            this.client = null;
            
            // Auto-reconnect based on reason and settings
            if (reason !== 'LOGOUT' && this.autoReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
                console.log(`🔄 Auto-reconnect enabled. Attempting to reconnect in ${this.reconnectDelay/1000} seconds...`);
                setTimeout(() => {
                    this.handleReconnect();
                }, this.reconnectDelay);
            } else if (reason === 'LOGOUT') {
                console.log('👋 User logged out manually. Auto-reconnect disabled.');
                this.autoReconnect = false;
            } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
                console.log('❌ Max reconnection attempts reached. Please manually reconnect from admin panel.');
                this.connectionState = 'FAILED';
            }
        });

        // Auth failure
        this.client.on('auth_failure', (msg) => {
            console.error('❌ WhatsApp authentication failed:', msg);
            this.isReady = false;
            this.isInitializing = false;
        });

        // Message received (for future interactions)
        this.client.on('message', async (message) => {
            try {
                console.log('📨 Received message:', message.body);
                
                // Get contact info
                const contact = await message.getContact();
                const chat = await message.getChat();
                
                const messageData = {
                    id: message.id.id,
                    body: message.body,
                    timestamp: new Date(message.timestamp * 1000),
                    from: contact.number,
                    fromName: contact.name || contact.pushname || contact.number,
                    isGroup: chat.isGroup,
                    chatName: chat.name,
                    hasMedia: message.hasMedia,
                    type: message.type,
                    isStatus: message.isStatus,
                    isForwarded: message.isForwarded
                };
                
                // Store message (keep last 100 messages)
                this.receivedMessages.unshift(messageData);
                if (this.receivedMessages.length > 100) {
                    this.receivedMessages = this.receivedMessages.slice(0, 100);
                }
                
                // Store/update contact info
                this.contacts.set(contact.number, {
                    number: contact.number,
                    name: contact.name || contact.pushname || contact.number,
                    profilePicUrl: await contact.getProfilePicUrl().catch(() => null),
                    lastSeen: new Date(),
                    isBlocked: contact.isBlocked
                });
                
                console.log(`📱 Message stored from ${messageData.fromName}: ${message.body.substring(0, 50)}${message.body.length > 50 ? '...' : ''}`);
                
            } catch (error) {
                console.error('❌ Error processing received message:', error);
            }
        });
    }

    /**
     * Send WhatsApp message (Enhanced with validation)
     */
    async sendMessage(phoneNumber, message, notificationType = 'general', notificationData = {}) {
        try {
            // Validate inputs
            if (!phoneNumber) {
                throw new Error('Phone number is required');
            }
            
            if (!message && notificationType === 'general') {
                throw new Error('Message content is required');
            }
            
            // Validate and format phone number
            const cleanNumber = this.formatPhoneNumber(phoneNumber);
            if (!this.validatePhoneNumber(phoneNumber)) {
                throw new Error(`Invalid phone number: ${phoneNumber}`);
            }
            
            if (!this.isReady) {
                console.log('⏳ WhatsApp not ready, queuing message...');
                this.messageQueue.push({ phoneNumber: cleanNumber, message, notificationType, notificationData });
                return { success: false, queued: true, error: 'WhatsApp service not ready' };
            }

            // Generate message from template if notification type provided
            let finalMessage = message;
            if (this.messageTemplates[notificationType]) {
                // For general template, ensure message is in notificationData
                if (notificationType === 'general' && !notificationData.message) {
                    notificationData.message = message;
                }
                finalMessage = this.messageTemplates[notificationType](notificationData);
            }
            
            // Validate final message
            this.validateMessage(finalMessage);

            // Send message with link preview enabled for rich URL cards
            const chatId = `${cleanNumber}@c.us`;
            const result = await this.client.sendMessage(chatId, finalMessage, { linkPreview: true });

            console.log(`✅ WhatsApp message sent to ${phoneNumber} (${cleanNumber}): ${finalMessage.substring(0, 50)}...`);
            
            // Store sent message
            const sentMessageData = {
                id: result.id.id,
                body: finalMessage,
                timestamp: new Date(),
                to: cleanNumber,
                toName: cleanNumber, // Will be updated if contact exists
                type: notificationType,
                originalPhoneNumber: phoneNumber,
                success: true
            };
            
            this.sentMessages.unshift(sentMessageData);
            if (this.sentMessages.length > 100) {
                this.sentMessages = this.sentMessages.slice(0, 100);
            }
            
            return {
                success: true,
                messageId: result.id.id,
                timestamp: new Date(),
                phoneNumber: cleanNumber,
                originalNumber: phoneNumber
            };

        } catch (error) {
            console.error('❌ Failed to send WhatsApp message:', error);
            
            // Enhanced error handling for specific cases
            if (error.message.includes('phone number is not registered')) {
                return { 
                    success: false, 
                    error: 'Phone number not registered on WhatsApp',
                    phoneNumber: phoneNumber 
                };
            }
            
            if (error.message.includes('Invalid phone number')) {
                return { 
                    success: false, 
                    error: `Invalid phone number format: ${phoneNumber}`,
                    phoneNumber: phoneNumber 
                };
            }
            
            if (error.message.includes('Execution context was destroyed') || 
                error.message.includes('navigation')) {
                console.log('🔄 WhatsApp session destroyed, marking as not ready');
                this.isReady = false;
                this.isInitializing = false;
                
                return { 
                    success: false, 
                    error: 'WhatsApp session lost, message queued for retry',
                    phoneNumber: phoneNumber,
                    queued: true
                };
            }
            
            return { 
                success: false, 
                error: error.message,
                phoneNumber: phoneNumber 
            };
        }
    }

    /**
     * Send WhatsApp document/file (Enhanced with validation)
     */
    async sendDocument(phoneNumber, filePath, filename = null, caption = '') {
        try {
            // Validate inputs
            if (!phoneNumber) {
                throw new Error('Phone number is required');
            }
            
            if (!filePath) {
                throw new Error('File path is required');
            }
            
            // Validate phone number
            const cleanNumber = this.formatPhoneNumber(phoneNumber);
            if (!this.validatePhoneNumber(phoneNumber)) {
                throw new Error(`Invalid phone number: ${phoneNumber}`);
            }
            
            if (!this.isReady || !this.client) {
                return { 
                    success: false, 
                    error: 'WhatsApp service not ready',
                    phoneNumber: phoneNumber 
                };
            }

            // Validate file
            this.validateFile(filePath);

            // Create MessageMedia from file
            const { MessageMedia } = require('whatsapp-web.js');
            const media = MessageMedia.fromFilePath(filePath);
            
            // Set filename if provided
            if (filename) {
                media.filename = filename;
            }
            
            // Set caption if provided
            if (caption && caption.trim() !== '') {
                media.caption = caption;
            }

            // Send document
            const chatId = `${cleanNumber}@c.us`;
            const result = await this.client.sendMessage(chatId, media);

            console.log(`📄 WhatsApp document sent to ${phoneNumber} (${cleanNumber}): ${filename || path.basename(filePath)}`);
            
            // Get file stats for logging
            const stats = fs.statSync(filePath);
            
            // Store sent document info
            const sentDocumentData = {
                id: result.id.id,
                filename: filename || path.basename(filePath),
                filePath: filePath,
                timestamp: new Date(),
                to: cleanNumber,
                toName: cleanNumber,
                originalPhoneNumber: phoneNumber,
                type: 'document',
                fileSize: stats.size,
                success: true
            };
            
            this.sentMessages.unshift(sentDocumentData);
            if (this.sentMessages.length > 100) {
                this.sentMessages = this.sentMessages.slice(0, 100);
            }

            return { 
                success: true, 
                messageId: result.id.id, 
                filename: filename || path.basename(filePath),
                phoneNumber: cleanNumber,
                originalNumber: phoneNumber,
                fileSize: stats.size,
                message: 'Document sent successfully' 
            };

        } catch (error) {
            console.error('❌ Error sending WhatsApp document:', error);
            
            // Enhanced error handling
            if (error.message.includes('File not found')) {
                return { 
                    success: false, 
                    error: `File not found: ${filePath}`,
                    phoneNumber: phoneNumber 
                };
            }
            
            if (error.message.includes('Invalid phone number')) {
                return { 
                    success: false, 
                    error: `Invalid phone number format: ${phoneNumber}`,
                    phoneNumber: phoneNumber 
                };
            }
            
            if (error.message.includes('Execution context was destroyed') || 
                error.message.includes('navigation')) {
                console.log('🔄 WhatsApp session destroyed, marking as not ready');
                this.isReady = false;
                this.isInitializing = false;
                
                return { 
                    success: false, 
                    error: 'WhatsApp session lost, cannot send document',
                    phoneNumber: phoneNumber
                };
            }
            
            return { 
                success: false, 
                error: error.message,
                phoneNumber: phoneNumber,
                filePath: filePath
            };
        }
    }

    /**
     * Send WhatsApp notification message with template
            
            // Handle specific errors
            if (error.message.includes('Execution context was destroyed') || 
                error.message.includes('navigation')) {
                console.log('🔄 WhatsApp session destroyed, marking as not ready');
                this.isReady = false;
                this.isInitializing = false;
                
                return { 
                    success: false, 
                    error: 'WhatsApp session lost, cannot send document' 
                };
            }
            
            return { success: false, error: error.message };
        }
    }

    /**
     * Send notification via WhatsApp based on notification type
     */
    async sendNotificationMessage(notification, userPhoneNumber) {
        if (!userPhoneNumber) {
            console.log('⚠️ No phone number provided for WhatsApp notification');
            return { success: false, error: 'No phone number' };
        }

        try {
            const notificationData = {
                orderId: notification.data?.orderId,
                customerName: notification.data?.customerName,
                total: notification.data?.total,
                status: notification.data?.status,
                taskTitle: notification.data?.taskTitle,
                ticketId: notification.data?.ticketId,
                priority: notification.data?.priority,
                dueDate: notification.data?.dueDate,
                deviceType: notification.data?.deviceType,
                issuesCount: notification.data?.issuesCount,
                estimatedCost: notification.data?.estimatedCost,
                partName: notification.data?.partName,
                quantity: notification.data?.quantity,
                requestId: notification.data?.requestId,
                itemName: notification.data?.itemName,
                newQuantity: notification.data?.newQuantity,
                newStatus: notification.data?.newStatus,
                updatedBy: notification.data?.updatedBy,
                alertMessage: notification.data?.alertMessage || notification.message,
                severity: notification.data?.severity || 'medium',
                timestamp: notification.createdAt,
                message: notification.message
            };

            return await this.sendMessage(
                userPhoneNumber,
                notification.message,
                notification.type,
                notificationData
            );

        } catch (error) {
            console.error('❌ Error sending notification via WhatsApp:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Format phone number for WhatsApp (Enhanced for Indian numbers)
     */
    formatPhoneNumber(phoneNumber) {
        if (!phoneNumber) {
            throw new Error('Phone number is required');
        }
        
        // Remove all non-numeric characters
        let cleaned = phoneNumber.replace(/\D/g, '');
        
        // Handle different Indian number formats
        if (cleaned.startsWith('0')) {
            // Remove leading 0 from Indian mobile numbers
            cleaned = cleaned.substring(1);
        }
        
        if (cleaned.length === 10 && cleaned.match(/^[6-9]/)) {
            // Indian mobile number (starts with 6, 7, 8, or 9)
            cleaned = '91' + cleaned;
        } else if (cleaned.length === 12 && cleaned.startsWith('91')) {
            // Already has Indian country code
            // Keep as is
        } else if (cleaned.length === 13 && cleaned.startsWith('191')) {
            // Remove duplicate country code
            cleaned = cleaned.substring(1);
        } else if (cleaned.length === 10 && !cleaned.match(/^[6-9]/)) {
            // US number format (fallback)
            cleaned = '1' + cleaned;
        } else {
            throw new Error(`Invalid phone number format: ${phoneNumber}`);
        }
        
        return cleaned;
    }

    /**
     * Validate phone number before sending
     */
    validatePhoneNumber(phoneNumber) {
        try {
            const formatted = this.formatPhoneNumber(phoneNumber);
            
            // Check for valid Indian mobile number
            if (formatted.length === 12 && formatted.startsWith('91')) {
                const mobileNumber = formatted.substring(2);
                return /^[6-9]\d{9}$/.test(mobileNumber);
            }
            
            // Check for valid US number (fallback)
            if (formatted.length === 11 && formatted.startsWith('1')) {
                return /^1\d{10}$/.test(formatted);
            }
            
            return false;
        } catch (error) {
            return false;
        }
    }

    /**
     * Validate message content
     */
    validateMessage(message) {
        if (message === null || message === undefined) {
            throw new Error('Message is null or undefined');
        }

        if (typeof message !== 'string') {
            throw new Error('Message must be a string');
        }

        if (message.trim() === '') {
            throw new Error('Message is empty');
        }

        // Check message length (WhatsApp has a 4096 character limit)
        const maxLength = 4096;
        if (message.length > maxLength) {
            throw new Error(`Message too long (max ${maxLength} characters)`);
        }

        return true;
    }

    /**
     * Validate file for sending
     */
    validateFile(filePath) {
        if (!filePath) {
            throw new Error('File path is required');
        }

        if (typeof filePath !== 'string') {
            throw new Error('File path must be a string');
        }

        if (filePath.trim() === '') {
            throw new Error('File path is empty');
        }

        // Check if file exists
        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }

        // Check if it's actually a file (not a directory)
        const stats = fs.statSync(filePath);
        if (!stats.isFile()) {
            throw new Error('Path is not a file');
        }

        // Check file size (100MB limit for WhatsApp)
        const maxSizeBytes = 100 * 1024 * 1024; // 100MB
        if (stats.size > maxSizeBytes) {
            throw new Error('File too large (max 100MB)');
        }

        // Check if file is empty
        if (stats.size === 0) {
            throw new Error('File is empty');
        }

        return { valid: true, size: stats.size };
    }

    /**
     * Process queued messages when client becomes ready
     */
    async processMessageQueue() {
        console.log(`📬 Processing ${this.messageQueue.length} queued messages...`);
        
        while (this.messageQueue.length > 0) {
            const { phoneNumber, message, notificationType, notificationData } = this.messageQueue.shift();
            
            try {
                await this.sendMessage(phoneNumber, message, notificationType, notificationData);
                // Small delay between messages to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 1000));
            } catch (error) {
                console.error('❌ Error processing queued message:', error);
            }
        }
    }

    /**
     * Get received messages
     */
    getReceivedMessages(limit = 50) {
        return this.receivedMessages.slice(0, limit);
    }

    /**
     * Get sent messages
     */
    getSentMessages(limit = 50) {
        return this.sentMessages.slice(0, limit);
    }

    /**
     * Get all contacts
     */
    getContacts() {
        return Array.from(this.contacts.values());
    }

    /**
     * Get conversation with a specific contact
     */
    getConversation(phoneNumber, limit = 20) {
        const cleanNumber = this.formatPhoneNumber(phoneNumber);
        
        const received = this.receivedMessages
            .filter(msg => msg.from === cleanNumber)
            .slice(0, limit)
            .map(msg => ({ ...msg, direction: 'received' }));
            
        const sent = this.sentMessages
            .filter(msg => msg.to === cleanNumber)
            .slice(0, limit)
            .map(msg => ({ ...msg, direction: 'sent' }));
            
        // Combine and sort by timestamp
        const conversation = [...received, ...sent]
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, limit);
            
        return conversation;
    }

    /**
     * Get WhatsApp service status including QR code
     */
    getStatus() {
        return {
            isReady: this.isReady,
            isInitializing: this.isInitializing,
            queuedMessages: this.messageQueue.length,
            hasSession: fs.existsSync(this.sessionPath),
            hasQRCode: !!this.currentQRCode,
            qrCodeDataURL: this.qrCodeDataURL,
            receivedCount: this.receivedMessages.length,
            sentCount: this.sentMessages.length,
            contactsCount: this.contacts.size
        };
    }

    /**
     * Get current QR code data URL for frontend display
     */
    getQRCodeDataURL() {
        return this.qrCodeDataURL;
    }

    /**
     * Check if QR code is available
     */
    hasQRCode() {
        return !!this.currentQRCode && !!this.qrCodeDataURL;
    }

    /**
     * Logout and destroy session
     */
    async logout() {
        try {
            if (this.client) {
                await this.client.logout();
                await this.client.destroy();
            }
            this.isReady = false;
            this.isInitializing = false;
            console.log('👋 WhatsApp service logged out successfully');
        } catch (error) {
            console.error('❌ Error logging out WhatsApp service:', error);
        }
    }

    /**
     * Restart WhatsApp service
     */
    async restart() {
        console.log('🔄 Restarting WhatsApp service...');
        await this.logout();
        await new Promise(resolve => setTimeout(resolve, 2000));
        await this.initialize();
    }

    /**
     * Send bulk messages (with rate limiting)
     */
    async sendBulkMessages(recipients) {
        const results = [];
        const delay = 2000; // 2 seconds between messages
        
        for (const recipient of recipients) {
            try {
                const result = await this.sendNotificationMessage(
                    recipient.notification,
                    recipient.phoneNumber
                );
                results.push({ ...recipient, result });
                
                // Rate limiting delay
                if (recipients.indexOf(recipient) < recipients.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            } catch (error) {
                results.push({ ...recipient, result: { success: false, error: error.message } });
            }
        }
        
        return results;
    }

    /**
     * Restart WhatsApp service
     */
    async restart() {
        console.log('🔄 Restarting WhatsApp service...');
        
        try {
            // Destroy existing client if it exists
            if (this.client) {
                try {
                    await this.client.destroy();
                } catch (error) {
                    console.log('⚠️ Error destroying client:', error.message);
                }
                this.client = null;
            }
            
            // Reset state
            this.isReady = false;
            this.isInitializing = false;
            this.currentQRCode = null;
            this.qrCodeDataURL = null;
            
            // Reinitialize
            await this.initialize();
            
            console.log('✅ WhatsApp service restarted successfully');
            return { success: true, message: 'WhatsApp service restarted' };
            
        } catch (error) {
            console.error('❌ Failed to restart WhatsApp service:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Force initialize by clearing session first
     */
    async forceInitialize() {
        console.log('🔧 Force initializing WhatsApp service (clearing session)...');
        
        try {
            // Destroy existing client
            if (this.client) {
                try {
                    await this.client.destroy();
                } catch (error) {
                    console.log('⚠️ Error destroying client:', error.message);
                }
                this.client = null;
            }
            
            // Clear session directory
            if (fs.existsSync(this.sessionPath)) {
                console.log('🗑️ Clearing WhatsApp session...');
                try {
                    const rimraf = require('rimraf');
                    rimraf.sync(this.sessionPath);
                } catch (error) {
                    // Fallback to manual deletion
                    console.log('Using fallback session clearing...');
                    this.clearSessionRecursive(this.sessionPath);
                }
            }
            
            // Reset state
            this.isReady = false;
            this.isInitializing = false;
            this.currentQRCode = null;
            this.qrCodeDataURL = null;
            
            // Initialize fresh
            await this.initialize();
            
            console.log('✅ WhatsApp service force initialized successfully');
            return { success: true, message: 'WhatsApp service force initialized with fresh session' };
            
        } catch (error) {
            console.error('❌ Failed to force initialize WhatsApp service:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Logout from WhatsApp
     */
    async logout() {
        console.log('👋 Logging out from WhatsApp...');
        
        try {
            if (this.client) {
                await this.client.logout();
                this.client = null;
            }
            
            // Reset state
            this.isReady = false;
            this.isInitializing = false;
            this.currentQRCode = null;
            this.qrCodeDataURL = null;
            
            console.log('✅ Logged out from WhatsApp successfully');
            return { success: true, message: 'Logged out successfully' };
            
        } catch (error) {
            console.error('❌ Failed to logout from WhatsApp:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Helper method to clear session directory recursively
     */
    clearSessionRecursive(dirPath) {
        if (fs.existsSync(dirPath)) {
            const files = fs.readdirSync(dirPath);
            files.forEach(file => {
                const filePath = path.join(dirPath, file);
                const stat = fs.statSync(filePath);
                if (stat.isDirectory()) {
                    this.clearSessionRecursive(filePath);
                } else {
                    fs.unlinkSync(filePath);
                }
            });
            fs.rmdirSync(dirPath);
        }
    }

    /**
     * Enable/disable auto-reconnect
     */
    setAutoReconnect(enabled) {
        this.autoReconnect = enabled;
        console.log(`🔄 Auto-reconnect ${enabled ? 'enabled' : 'disabled'}`);
        
        if (enabled && this.connectionState === 'FAILED') {
            // Reset and try to reconnect
            this.reconnectAttempts = 0;
            this.connectionState = 'DISCONNECTED';
            this.handleReconnect();
        }
        
        return {
            success: true,
            autoReconnect: this.autoReconnect,
            message: `Auto-reconnect ${enabled ? 'enabled' : 'disabled'}`
        };
    }

    /**
     * Force reconnect now
     */
    async forceReconnect() {
        console.log('🔄 Force reconnect requested...');
        
        try {
            // Reset counters
            this.reconnectAttempts = 0;
            this.reconnectDelay = 30000;
            this.connectionState = 'RECONNECTING';
            
            // Destroy current connection
            if (this.client) {
                await this.client.destroy();
            }
            
            this.isReady = false;
            this.isInitializing = false;
            this.client = null;
            
            // Reinitialize
            await this.initialize();
            
            return {
                success: true,
                message: 'Reconnection initiated',
                status: this.getConnectionStatus()
            };
        } catch (error) {
            console.error('❌ Force reconnect failed:', error);
            return {
                success: false,
                error: error.message,
                message: 'Force reconnect failed'
            };
        }
    }

    /**
     * Get detailed status for admin dashboard
     */
    getDetailedStatus() {
        const status = this.getConnectionStatus();
        
        return {
            ...status,
            uptime: this.lastActivity ? Date.now() - this.lastActivity : 0,
            nextReconnectIn: this.connectionState === 'RECONNECTING' ? this.reconnectDelay : null,
            queuedMessages: this.messageQueue.length,
            sentMessagesCount: this.sentMessages.length,
            receivedMessagesCount: this.receivedMessages.length,
            contactsCount: this.contacts.size,
            settings: {
                autoReconnect: this.autoReconnect,
                maxReconnectAttempts: this.maxReconnectAttempts,
                keepAliveInterval: this.keepAliveInterval ? 60000 : null
            }
        };
    }

    /**
     * Clean up on shutdown
     */
    async shutdown() {
        console.log('🛑 Shutting down WhatsApp service...');
        
        this.autoReconnect = false;
        
        if (this.keepAliveInterval) {
            clearInterval(this.keepAliveInterval);
            this.keepAliveInterval = null;
        }
        
        if (this.client && this.isReady) {
            try {
                // Don't logout, just destroy to preserve session
                await this.client.destroy();
            } catch (error) {
                console.log('⚠️ Error during shutdown:', error.message);
            }
        }
        
        console.log('✅ WhatsApp service shutdown complete');
    }
}

// Export singleton instance
const whatsAppService = new WhatsAppService();

// Start auto-initialization after the instance is created
whatsAppService.startAutoInitialization();

module.exports = whatsAppService;
