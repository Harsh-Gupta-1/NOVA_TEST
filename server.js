const express = require('express');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(express.json());

// Configuration from environment variables
const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'your_verify_token_here';
const ACCESS_TOKEN = process.env.ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;

// Store processed message IDs to prevent duplicates
const processedMessages = new Set();
const MESSAGE_CACHE_SIZE = 1000;

// Webhook verification endpoint (GET)
app.get('/webhook', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    console.log('📞 Webhook verification request received');
    console.log('Mode:', mode);
    console.log('Token:', token);

    if (mode && token) {
        if (mode === 'subscribe' && token === VERIFY_TOKEN) {
            console.log('✅ Webhook verified successfully!');
            res.status(200).send(challenge);
        } else {
            console.log('❌ Verification failed - token mismatch');
            res.sendStatus(403);
        }
    } else {
        console.log('❌ Verification failed - missing parameters');
        res.sendStatus(400);
    }
});

// Webhook endpoint to receive messages (POST)
app.post('/webhook', async (req, res) => {
    console.log('\n📨 Incoming webhook event:');
    console.log(JSON.stringify(req.body, null, 2));

    try {
        const entry = req.body.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;
        const messages = value?.messages;

        if (messages && messages.length > 0) {
            const message = messages[0];
            const messageId = message.id;

            // Check if we've already processed this message
            if (processedMessages.has(messageId)) {
                console.log(`⏭️ Skipping duplicate message: ${messageId}`);
                res.sendStatus(200);
                return;
            }

            // Add to processed set
            processedMessages.add(messageId);
            
            // Keep cache size manageable
            if (processedMessages.size > MESSAGE_CACHE_SIZE) {
                const firstItem = processedMessages.values().next().value;
                processedMessages.delete(firstItem);
            }

            const from = message.from;
            const messageBody = message.text?.body;
            const messageType = message.type;

            console.log('\n💬 MESSAGE RECEIVED:');
            console.log('├─ From:', from);
            console.log('├─ Type:', messageType);
            console.log('├─ Message ID:', messageId);
            console.log('└─ Content:', messageBody);

            // Send 200 OK BEFORE processing to prevent timeouts
            res.sendStatus(200);

            // NOW process the message asynchronously
            processMessageAsync(message, from, messageType, messageBody, messageId);
        } else {
            // Check for message status updates
            const statuses = value?.statuses;
            if (statuses && statuses.length > 0) {
                const status = statuses[0];
                console.log('\n📊 MESSAGE STATUS UPDATE:');
                console.log('├─ Message ID:', status.id);
                console.log('├─ Status:', status.status);
                console.log('└─ Timestamp:', status.timestamp);
            }
            
            res.sendStatus(200);
        }
    } catch (error) {
        console.error('❌ Error processing webhook:', error.message);
        console.error('Stack:', error.stack);
        // Still send 200 to prevent Meta from retrying
        res.sendStatus(200);
    }
});

// Separate async function to process messages after sending 200 OK
async function processMessageAsync(message, from, messageType, messageBody, messageId) {
    try {
        // Handle different message types
        if (messageType === 'text') {
            console.log(`\n📝 Text message from ${from}: "${messageBody}"`);
            
            // Auto-reply logic
            if (messageBody.toLowerCase().includes('hello')) {
                await sendWhatsAppMessage(from, 'Hello! Thanks for reaching out.');
            } else if (messageBody.toLowerCase().includes('help')) {
                await sendWhatsAppMessage(from, 'How can I help you today?');
            } else {
                // Echo back for testing
                await sendWhatsAppMessage(from, `I received your message: "${messageBody}"`);
            }
        } else if (messageType === 'image') {
            console.log(`\n🖼️ Image message received from ${from}`);
            await sendWhatsAppMessage(from, 'Thanks for the image!');
        } else if (messageType === 'audio') {
            console.log(`\n🎵 Audio message received from ${from}`);
            await sendWhatsAppMessage(from, 'I received your audio message.');
        } else {
            console.log(`\n📎 ${messageType} message received from ${from}`);
        }
    } catch (error) {
        console.error('❌ Error in async message processing:', error.message);
        console.error('Stack:', error.stack);
    }
}

// Function to send WhatsApp message
async function sendWhatsAppMessage(to, messageText) {
    if (!ACCESS_TOKEN || !PHONE_NUMBER_ID) {
        console.error('❌ Missing ACCESS_TOKEN or PHONE_NUMBER_ID');
        return;
    }

    const url = `https://graph.facebook.com/v18.0/${PHONE_NUMBER_ID}/messages`;
    
    const data = {
        messaging_product: 'whatsapp',
        to: to,
        type: 'text',
        text: {
            body: messageText
        }
    };

    try {
        console.log(`\n📤 Sending message to ${to}...`);
        console.log('Message:', messageText);

        const response = await axios.post(url, data, {
            headers: {
                'Authorization': `Bearer ${ACCESS_TOKEN}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('✅ Message sent successfully!');
        console.log('Response:', JSON.stringify(response.data, null, 2));
        return response.data;
    } catch (error) {
        console.error('❌ Error sending message:');
        console.error('Status:', error.response?.status);
        console.error('Error:', error.response?.data || error.message);
        throw error;
    }
}

// API endpoint to send messages from your backend
app.post('/send-message', async (req, res) => {
    const { to, message } = req.body;

    if (!to || !message) {
        return res.status(400).json({ 
            error: 'Missing required fields: to, message' 
        });
    }

    try {
        const result = await sendWhatsAppMessage(to, message);
        res.json({ 
            success: true, 
            data: result 
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'running',
        timestamp: new Date().toISOString(),
        config: {
            port: PORT,
            hasAccessToken: !!ACCESS_TOKEN,
            hasPhoneNumberId: !!PHONE_NUMBER_ID,
            hasVerifyToken: !!VERIFY_TOKEN,
            phoneNumberId: PHONE_NUMBER_ID // Show actual value for debugging
        },
        processedMessagesCount: processedMessages.size
    });
});

// Start server
app.listen(PORT, () => {
    console.log('\n🚀 WhatsApp Business API Server Started!');
    console.log('═══════════════════════════════════════');
    console.log(`📍 Server running on port: ${PORT}`);
    console.log(`🔗 Webhook URL: http://localhost:${PORT}/webhook`);
    console.log(`💚 Health check: http://localhost:${PORT}/health`);
    console.log('═══════════════════════════════════════');
    console.log('\n📋 Configuration Status:');
    console.log('├─ ACCESS_TOKEN:', ACCESS_TOKEN ? '✅ Set' : '❌ Missing');
    console.log('├─ PHONE_NUMBER_ID:', PHONE_NUMBER_ID ? `✅ ${PHONE_NUMBER_ID}` : '❌ Missing');
    console.log('└─ VERIFY_TOKEN:', VERIFY_TOKEN ? '✅ Set' : '❌ Missing');
    
    if (!PHONE_NUMBER_ID || PHONE_NUMBER_ID.length < 10) {
        console.log('\n⚠️ WARNING: PHONE_NUMBER_ID looks incomplete!');
        console.log('   Current value:', PHONE_NUMBER_ID);
        console.log('   It should be a long numeric ID (e.g., 123456789012345)');
    }
    
    console.log('\n⏳ Waiting for incoming messages...\n');
});

// Export for testing
module.exports = { app, sendWhatsAppMessage };