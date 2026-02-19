
import { PlaidService } from './src/services/api/plaidService.js';

async function testLiabilities() {
    try {
        console.log('Testing PlaidService.getLiabilities()...');
        const response = await PlaidService.getLiabilities();
        console.log('Response:', JSON.stringify(response, null, 2));
    } catch (error) {
        console.error('Error:', error);
    }
}

testLiabilities();
