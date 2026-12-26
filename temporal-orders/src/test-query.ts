import { createOrderClient } from './client';

async function main() {
    const orderId = 23;

    const { client, status } = await createOrderClient();

    try {
        const result = await status(orderId);

        console.log('Order ID:', orderId);
        console.log('Workflow Status:', result);
    } finally {
        await client.connection.close();
    }
}

main().catch((err) => {
    console.error('Query test failed:', err);
    process.exit(1);
});