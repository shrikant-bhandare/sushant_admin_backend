const axios = require("axios");

exports.getAllChats = async (req, res) => {
    try {
        // Fetch WhatsApp chats from third-party API
        const whatsappChats = await axios.get("https://third-party-api.com/whatsapp/chats", {
            headers: { Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}` },
        });

        // Fetch Instagram chats from third-party API
        const instagramChats = await axios.get("https://third-party-api.com/instagram/chats", {
            headers: { Authorization: `Bearer ${process.env.INSTAGRAM_API_TOKEN}` },
        });

        res.status(200).json({
            success: true,
            chats: [
                ...whatsappChats.data.chats.map((chat) => ({ ...chat, platform: "WhatsApp" })),
                ...instagramChats.data.chats.map((chat) => ({ ...chat, platform: "Instagram" })),
            ],
        });
    } catch (error) {
        console.error("Error fetching chats:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch chats.",
        });
    }
};

exports.sendMessage = async (req, res) => {
    const { chatId, platform, message } = req.body;

    try {
        let response;
        if (platform === "WhatsApp") {
            // Send message via WhatsApp API
            response = await axios.post(
                `https://third-party-api.com/whatsapp/send-message`,
                { chatId, message },
                { headers: { Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}` } }
            );
        } else if (platform === "Instagram") {
            // Send message via Instagram API
            response = await axios.post(
                `https://third-party-api.com/instagram/send-message`,
                { chatId, message },
                { headers: { Authorization: `Bearer ${process.env.INSTAGRAM_API_TOKEN}` } }
            );
        }

        res.status(200).json({
            success: true,
            message: "Message sent successfully.",
            data: response.data,
        });
    } catch (error) {
        console.error("Error sending message:", error);
        res.status(500).json({
            success: false,
            message: "Failed to send message.",
        });
    }
};
