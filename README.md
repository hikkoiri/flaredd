# flaredd

!["flaredd"](./logo.png)

- [flaredd](#flaredd)
  - [About](#about)
  - [Configuration](#configuration)
  - [Development](#development)
  - [Deployment as systemd service](#deployment-as-systemd-service)


## About
Small DynDNS client to update a specific record in Cloudflare and sending a notification to Slack.

## Configuration

| Variable                   | Description                                                                                 |
|---------------------------|---------------------------------------------------------------------------------------------|
| `PORT`                    | Port on which the application runs.                                                          |
| `SCHEDULED_CHECK_IN_MINUTES` | Interval (in minutes) for scheduled IP checks and updates.                                 |
| `DOMAIN_NAME`             | The domain name whose DNS record will be updated.                                            |
| `CLOUDFLARE_ZONE_ID`      | Cloudflare Zone ID for the domain.                                                           |
| `CLOUDFLARE_RECORD_ID`    | Cloudflare DNS Record ID to update.                                                          |
| `CLOUDFLARE_API_TOKEN`    | API token for authenticating requests to Cloudflare.                                         |
| `SLACK_WEBHOOK_URL`       | Slack webhook URL for sending notifications.                                                 |

## Development
```js
npm i 
npm run dev
```

## Deployment as systemd service

You can simply run this as Linux service. Adapt the template file `flaredd.service` and store it in the right location:

```bash
sudo nano /etc/systemd/system/flaredd.service
#enter systemd file content
sudo systemctl --system daemon-reload
sudo systemctl enable flaredd
sudo systemctl start flaredd
sudo systemctl status flaredd
```

