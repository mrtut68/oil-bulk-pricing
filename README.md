# BULK OIL PRICING

A simple web application for oil distribution managers to set bulk customer pricing based on trailing 12-month purchase volume and current product costs.

## Share with your team

To put this online so others can use it, see **[DEPLOY.md](DEPLOY.md)**. The fastest option is [Netlify Drop](https://app.netlify.com/drop) — drag this folder onto the page and share the URL.

## Pricing Rules

1. **Monthly average** = Trailing 12-month gallons ÷ 12
2. **Standard tier** (< 100 gallons/month): Customer price = Cost + **23%**
3. **Mid volume tier** (100–300 gallons/month): Customer price = Cost + **19%**
4. **High volume tier** (> 300 gallons/month): Customer price = Cost + **17%**

## Getting Started

No installation required. Open `index.html` in any modern web browser:

1. Double-click `index.html`, or
2. Right-click → Open with → Chrome, Edge, or Firefox

Your data is saved automatically in the browser (localStorage).

## How to Use

### 1. Set oil grade costs

Enter the current cost per gallon for each VP motor oil grade:

- VP synthetic blend 5w20
- VP synthetic blend 5w30
- VP synthetic blend 10w30
- VP Synthetic 5w20
- VP Synthetic 5w30
- VP Synthetic 0w20
- VP 15w40 CK-4
- VP 10w30 CK-4

### 2. Import customers

Prepare a CSV file with these columns:

| Column | Required | Description |
|--------|----------|-------------|
| Customer Name | Yes | Customer or account name |
| T12M Gallons | Yes | Total gallons purchased in the trailing 12 months |
| Customer ID | No | Account or customer number |

Click **Choose CSV File** to import, or use **Download Template** for a starter file.

A sample file (`sample-customers.csv`) is included in this folder.

Accounts whose names start with **Rapid Lube** are automatically combined into a single **Rapid Lube** location (gallons summed).

### 3. Review calculated pricing

The table shows each customer's:

- Trailing 12-month gallons
- Average monthly gallons
- Pricing tier (17%, 19%, or 23% margin)
- Calculated price per gallon for each oil grade

Use the search box to filter customers. Click **Export Pricing CSV** to download the full pricing sheet for your records or ERP system.

## Example

If VP Synthetic 5w30 costs **$4.20/gal** and a customer averaged **450 gal/month** (5,400 T12M):

- Tier: High volume (17%)
- Customer price: $4.20 × 1.17 = **$4.914/gal**

If a customer averaged **200 gal/month** (2,400 T12M):

- Tier: Mid volume (19%)
- Customer price: $4.20 × 1.19 = **$4.998/gal**

If another customer averaged **80 gal/month** (960 T12M):

- Tier: Standard (23%)
- Customer price: $4.20 × 1.23 = **$5.166/gal**
