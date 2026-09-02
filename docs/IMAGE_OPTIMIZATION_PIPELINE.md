# Vfinfit Asset & Image Optimization Pipeline

This document explains the automated asset compression architecture deployed across the Vfinfit platform and how to import the provided **n8n Image Optimization Workflow**.

---

## 1. Problem & Performance Impact
Lighthouse audits identified that uncompressed PNG raster files and unbuffered video media caused **17.8 MB of initial payload weight**, dragging page performance down to 65/100 and ballooning Largest Contentful Paint (LCP) to 6.3 seconds.

### Optimization Strategy
1. **Format Conversion**: All raster `.png` images converted to `.webp` at quality 82%.
2. **Dimension Matching**: Images resized from $1024\text{px}+$ down to display-native maximum $924\text{px}$.
3. **Savings Achieved**:
   - `deposit-protection`: 1,725 KB $\rightarrow$ 78 KB (**96% reduction**)
   - `fee-transparency`: 1,697 KB $\rightarrow$ 57 KB (**97% reduction**)
   - `regulatory-licensing`: 1,644 KB $\rightarrow$ 68 KB (**96% reduction**)
   - `risk-disclosure`: 1,618 KB $\rightarrow$ 69 KB (**96% reduction**)
   - `enterprise-security`: 1,479 KB $\rightarrow$ 63 KB (**96% reduction**)
   - `logo / branding`: 547 KB $\rightarrow$ 4 KB (**100% reduction**)
   - **Total Image Payload**: **9.63 MB $\rightarrow$ 0.35 MB (97% total reduction)**

---

## 2. n8n Automation Workflow Setup

The pipeline is pre-configured in [`ai-agent/n8n/vfinfit-image-optimization-pipeline.json`](file:///c:/Users/variz/Desktop/INTERSHIP/finfit/ai-agent/n8n/vfinfit-image-optimization-pipeline.json).

### How to Import into n8n:
1. Open your n8n dashboard (e.g. `http://localhost:5678` or your cloud instance).
2. Click **Workflows** $\rightarrow$ **Import from File...**
3. Select `ai-agent/n8n/vfinfit-image-optimization-pipeline.json`.
4. Click **Activate Workflow**.

### Workflow Architecture:
- **Webhook Intake**: Listens on `POST /webhook/optimize-asset` for multipart image uploads.
- **Inspect & Metadata**: Analyzes image dimensions, MIME type, and original file byte weight.
- **WebP & Sharp Transform**: Converts PNG/JPEG binaries to high-efficiency WebP.
- **Storage / CDN Response**: Returns optimization ratio, compressed binary, and public CDN URL.
