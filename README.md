# WhatsApp Business API Server

A simple Node.js server that integrates with WhatsApp Business API to receive and send messages.

## Features

- ✅ Webhook verification for WhatsApp
- 📨 Receive messages from WhatsApp users
- 📤 Send messages to WhatsApp users
- 📊 Message status tracking
- 🔍 Comprehensive console logging
- 🚀 Easy to deploy

## Prerequisites

1. **Meta Developer Account**: Create an account at [developers.facebook.com](https://developers.facebook.com)
2. **WhatsApp Business App**: Set up a WhatsApp Business App in Meta Developer Console
3. **Node.js**: Version 14 or higher

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and add your credentials:

```env
ACCESS_TOKEN=your_whatsapp_access_token
PHONE_NUMBER_ID=your_phone_number_id
VERIFY_TOKEN=your_custom_verify_token
PORT=3000
```

**Where to find these values:**

- **ACCESS_TOKEN**: Meta Developer Console → Your App → WhatsApp → API Setup → Temporary/Permanent Access Token
- **PHONE_NUMBER_ID**: Meta Developer Console → Your App → WhatsApp → API Setup → Phone Number ID
- **VERIFY_TOKEN**: Create your own random string (e.g., `my_secure_token_123`)

### 3. Run the Server

**Development mode (with auto-restart):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:3000`

## Setting Up Webhook in Meta Developer Console

1. Go to Meta Developer Console → Your App → WhatsApp → Configuration
2. Click "Edit" next to Webhook
3. Enter your webhook URL:
   - **Callback URL**: `https://your-domain.com/webhook` (use ngrok for local testing)
   - **Verify Token**: The same token you set in `.env` as `VERIFY_TOKEN`
4. Click "Verify and Save"
5. Subscribe to webhook fields: `messages`

### Using ngrok for Local Testing

If you're testing locally, use ngrok to expose your local server:

```bash
ngrok http 3000
```

Use the ngrok HTTPS URL as your webhook callback URL.

## API Endpoints

### 1. Webhook Verification (GET)
- **URL**: `/webhook`
- **Method**: GET
- **Purpose**: WhatsApp uses this to verify your webhook
- **Handled automatically by WhatsApp**

### 2. Receive Messages (POST)
- **URL**: `/webhook`
- **Method**: POST
- **Purpose**: Receives incoming messages from WhatsApp
- **Handled automatically by WhatsApp**

### 3. Send Message (POST)
- **URL**: `/send-message`
- **Method**: POST
- **Purpose**: Send a message to a WhatsApp user from your backend

**Request Body:**
```json
{
  "to": "1234567890",
  "message": "Hello from the backend!"
}
```

**Example using curl:**
```bash
curl -X POST http://localhost:3000/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "to": "1234567890",
    "message": "Hello from the backend!"
  }'
```

**Example using JavaScript:**
```javascript
fetch('http://localhost:3000/send-message', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    to: '1234567890',
    message: 'Hello from the backend!'
  })
});
```

### 4. Health Check (GET)
- **URL**: `/health`
- **Method**: GET
- **Purpose**: Check server status and configuration

## Console Logging

The server provides detailed console logs for all operations:

- 📞 Webhook verification requests
- 📨 Incoming messages with sender info and content
- 📤 Outgoing messages with delivery status
- 📊 Message status updates (sent, delivered, read)
- ❌ Error messages with details

## Message Flow

### Receiving Messages:
1. User sends message on WhatsApp
2. WhatsApp sends POST request to `/webhook`
3. Server logs the message details in console
4. Server can process and respond automatically

### Sending Messages:
1. Your backend calls `/send-message` endpoint
2. Server sends message via WhatsApp API
3. Message delivered to user's WhatsApp
4. Status updates logged in console

## Deployment

When deploying to production:

1. Set environment variables on your hosting platform
2. Ensure your server is accessible via HTTPS
3. Update webhook URL in Meta Developer Console
4. Monitor logs for incoming messages

### Recommended Hosting Platforms:
- Heroku
- Railway
- Render
- DigitalOcean
- AWS EC2

## Troubleshooting

### Webhook Verification Fails
- Ensure `VERIFY_TOKEN` in `.env` matches the token in Meta Developer Console
- Check that your server is publicly accessible

### Messages Not Received
- Verify webhook is subscribed to `messages` field
- Check that your WhatsApp number is verified
- Review console logs for errors

### Cannot Send Messages
- Verify `ACCESS_TOKEN` is valid and not expired
- Ensure `PHONE_NUMBER_ID` is correct
- Check recipient number format (include country code without +)

## Security Notes

- Never commit `.env` file to version control
- Use permanent access tokens for production
- Implement rate limiting for production use
- Add authentication to `/send-message` endpoint for production

## License

ISC
