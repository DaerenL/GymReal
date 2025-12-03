# Accessing the App on Your Phone

## Your Local IP Address
**192.168.1.115**

## Steps to Access on Phone

### 1. Make sure both devices are on the same WiFi network
- Your computer and phone must be connected to the same WiFi network

### 2. Start the servers

**Backend:**
```bash
cd backend
npm start
# or
npm run dev
```

**Frontend:**
```bash
cd frontend
npm run dev
```

### 3. Access from your phone

Open your phone's browser and go to:
```
http://192.168.1.115:3000
```

### 4. If it doesn't work

**Check Windows Firewall:**
1. Open Windows Defender Firewall
2. Click "Allow an app or feature through Windows Defender Firewall"
3. Make sure Node.js is allowed for both Private and Public networks

**Or temporarily disable firewall for testing:**
- Go to Windows Security > Firewall & network protection
- Turn off firewall temporarily (only for testing!)

**Alternative: Use your computer's hostname**
- Find your computer name in System Settings
- Try: `http://YOUR-COMPUTER-NAME:3000`

## Environment Variables

The API URL is now automatically detected! If you access the app from your phone at `http://192.168.1.115:3000`, it will automatically use `http://192.168.1.115:3001` for the backend API.

If you need to set it explicitly, create a `.env.local` file in the `frontend` directory:
```env
NEXT_PUBLIC_API_URL=http://192.168.1.115:3001
```

## Troubleshooting

- **Can't connect**: Make sure both devices are on the same WiFi
- **Connection refused**: Check Windows Firewall settings
- **API errors**: Make sure backend is running and accessible
- **CORS errors**: Backend CORS is configured to allow your local IP

### Camera Access on Phone

**⚠️ Important**: Mobile browsers require HTTPS to access the camera. When accessing via HTTP (`http://192.168.1.115:3000`), the camera will be blocked.

**Solutions:**

1. **Use your computer's browser** (recommended for testing):
   - Access at `http://localhost:3000` on your computer
   - Camera works on localhost without HTTPS

2. **Set up HTTPS locally** (for phone access):
   - Use a tool like [ngrok](https://ngrok.com/) to create an HTTPS tunnel
   - Or use [mkcert](https://github.com/FiloSottile/mkcert) to create local SSL certificates
   - Or use a service like [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)

3. **Use file upload instead** (workaround):
   - We could add a file input option as a fallback for HTTP access

