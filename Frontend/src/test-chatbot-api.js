// Test script to check if chatbot API is accessible
// Run this in browser console or as a separate test

const testChatbotAPI = async () => {
    const API_URL = 'http://192.168.1.71:8000/chat';

    console.log('🧪 Testing Chatbot API...');
    console.log('📍 URL:', API_URL);

    try {
        console.log('📤 Sending test request...');

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: 'test',
                language: 'en'
            }),
        });

        console.log('📡 Response Status:', response.status);
        console.log('📡 Response OK:', response.ok);

        if (response.ok) {
            const data = await response.json();
            console.log('✅ SUCCESS! Response:', data);
            return { success: true, data };
        } else {
            const errorText = await response.text();
            console.error('❌ Server Error:', errorText);
            return { success: false, error: errorText };
        }

    } catch (error) {
        console.error('❌ Network Error:', error);
        console.error('Error Type:', error.name);
        console.error('Error Message:', error.message);

        if (error.message.includes('Failed to fetch')) {
            console.error('');
            console.error('🔍 Possible Issues:');
            console.error('1. Backend server is not running at http://192.168.1.71:8000');
            console.error('2. CORS is not enabled on the backend');
            console.error('3. Network connectivity issue');
            console.error('4. Firewall blocking the connection');
            console.error('');
            console.error('💡 Try running this in terminal:');
            console.error('curl -X POST http://192.168.1.71:8000/chat -H "Content-Type: application/json" -d \'{"query":"test","language":"en"}\'');
        }

        return { success: false, error: error.message };
    }
};

// Run the test
testChatbotAPI();

export default testChatbotAPI;
