const express = require('express')
const cron = require('node-cron')
require('log-timestamp');
require('dotenv').config()

//config
const port = process.env.PORT || 7007
const scheduledCheckInMinutes = process.env.SCHEDULED_CHECK_IN_MINUTES || 1;
const domainName = process.env.DOMAIN_NAME;
const cloudflareZoneId = process.env.CLOUDFLARE_ZONE_ID;
const cloudflareRecordId = process.env.CLOUDFLARE_RECORD_ID;
const cloudflareApiToken = process.env.CLOUDFLARE_API_TOKEN;
const slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;


//state
let latestIp = undefined;


async function checkIpChange() {
    console.log('Checking for IP change...');

    const currentIp = await fetch('https://api.ipify.org').then(res => res.text()).catch(err => {
        console.error('Failed to fetch current IP:', err);
        throw new Error('Failed to fetch current IP', err);
    });

    if (latestIp === currentIp) {
        console.log(`IP has not changed: ${currentIp}`);
        return
    }

    if (!currentIp.match(/^\d+\.\d+\.\d+\.\d+$/)) {
        console.warn(`Response is not an IP address.`);
        return
    }

    const changeMessage = latestIp ? `IP changed from ${latestIp} to ${currentIp}` : `Initial IP detected: ${currentIp}`;
    console.log(changeMessage);
    latestIp = currentIp;

    const updateResponse = await fetch(`https://api.cloudflare.com/client/v4/zones/${cloudflareZoneId}/dns_records/${cloudflareRecordId}`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${cloudflareApiToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            type: 'A',
            name: domainName,
            content: currentIp,
            ttl: 1,
            proxied: false
        })
    });

    const updateData = await updateResponse.json();
    if (updateData.success) {
        console.log(`Successfully updated DNS record for ${domainName} to ${currentIp}`);
    } else {
        console.error('Failed to update DNS record:', updateData.errors);
        throw new Error('DNS update failed', updateData.errors);
    }

    try {
        const notificationMessage = `✅ ${changeMessage}\n🌐 DNS Update Response Code: ${updateResponse.status}`;
        await notifyOverSlackWebhook(notificationMessage);
    } catch (err) {
        // Slack notification fails, there is no reason throw the error message later on
        console.error('Failed to send Slack notification:', err);
    }
}

async function notifyOverSlackWebhook(message) {
    await fetch(slackWebhookUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: message })
    });
    console.log('Sent notification to Slack.');
}

const app = express()
app.get('/', async (req, res) => {
    console.log('Received request to check for IP change ad-hoc');
    try {
        await checkIpChange();
        res.send('OK');
    } catch (error) {
        console.error('❌ Error occurred during processing:', error);
        await notifyOverSlackWebhook(`Error occurred during processing: ${error.message}`);
        res.status(500).send(JSON.stringify({ error: error.message }));
    }
})

app.listen(port, async () => {
    console.log(`flaredd listening on port ${port}`)
    console.log('Performing initial IP check on startup...');
    await checkIpChange();
})

cron.schedule(`*/${scheduledCheckInMinutes} * * * *`, async () => {
    console.log('Running scheduled task')
    await checkIpChange();
})