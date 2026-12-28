// Query demonstration: connect to Temporal, read an existing workflow's current OrderStatus without changing workflow state, print the result, and close the client connection. Change orderId to an existing execution when testing.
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