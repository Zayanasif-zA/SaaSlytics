# SaaSlytics Data Dictionary (project document)
Dataset: AWS SaaS Sales (Kaggle), sample B2B sales records from 2020 to 2023. Each row is one product line of an order.
- order_id: identifier of an order. One order can have several rows.
- order_date: date of the order.
- customer, customer_id: the company that bought.
- contact_name: contact person at the customer.
- country, city, region, subregion: location. Regions are AMER, EMEA and APJ.
- industry: business sector of the customer.
- segment: SMB, Strategic or Enterprise.
- product: software product sold.
- license: license key.
- sales: revenue of the row.
- quantity: number of licenses.
- discount: discount as a fraction, 0.2 means 20 percent.
- profit: profit of the row. A negative value is a loss.
- month: month of the order, derived during cleaning.
- unit_price: sales divided by quantity, derived during cleaning.
The dataset has no returns, cancellations, cost or stock fields.
