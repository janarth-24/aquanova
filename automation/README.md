# Califnco AI Marketing Automation (n8n + Google Sheets + Cloudinary + Instagram)

## Workflow Steps
1. **Scheduled Trigger:** Runs daily at 10:00 AM (`0 10 * * *`).
2. **Google Sheets Integration:** Reads rows from the `Campaigns` sheet where `status == PENDING`.
3. **AI Caption Generation:** Calls an LLM API to write a product-focused Instagram caption + hashtags.
4. **Cloudinary Upload:** Uploads/optimizes the approved product image and returns a public `secure_url`.
5. **Instagram Graph API:**
   - Step A: `POST /{IG_USER_ID}/media` creates a media container.
   - Step B: `POST /{IG_USER_ID}/media_publish` publishes the post.
6. **Status Tracking & Error Logging:** Updates the Google Sheet row to `PUBLISHED` (with `instagram_post_id` and `published_at`) or logs failures to `status = ERROR` with `error_message`.

## Setup
1. Import `google-sheets-template.csv` into a Google Sheet named `Campaigns`.
2. Host n8n (n8n Cloud, Railway, or Docker) and import `califnco-instagram-workflow.json`.
3. Configure environment variables in n8n:
   - `GOOGLE_SHEET_ID`
   - `OPENAI_API_KEY`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`
   - `IG_USER_ID`, `IG_ACCESS_TOKEN`
