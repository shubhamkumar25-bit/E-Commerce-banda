# JEEVAN SHAILI Ayurvedic E-Commerce Platform

JEEVAN SHAILI PVT. LTD. provides Ayurvedic Dant Manjan inspired by traditional Ayurvedic oral care practices.

## Brand

- **Brand**: JEEVAN SHAILI
- **Company**: JEEVAN SHAILI PVT. LTD.
- **Product**: Jeevan Shaili Ayurvedic Dant Manjan
- **Founder**: Pushpendra Kumar Rajpoot
- **Developer**: Shubham Kumar Yadav
- **Address**: BANGALIPURA, BANDA, UTTAR PRADESH - 210001, INDIA
- **Phone**: +91 7607033877
- **Email**: jeevanshailipvtltd@gmail.com

## Stack

- React 18, TypeScript, Vite, Tailwind CSS
- Node.js, Express, TypeScript, MongoDB, Mongoose
- JWT authentication and Razorpay/Cash on Delivery checkout

## Development

This repository has separate backend and frontend Node.js projects. Install their dependencies from the repository root with:

```bash
npm run install:all
```

(Or run `npm install` inside `backend/` and inside `frontend/` separately.) Then start the servers in two terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

The backend runs on port 5000 and the frontend on port 5173. Configure `backend/.env` before starting the API:

```bash
cp backend/.env.example backend/.env
```

Then replace `MONGODB_URI` with your MongoDB Atlas connection string. Also set a strong `JWT_SECRET` (the API refuses to start with a placeholder or short secret), a strong admin password for `ADMIN_PASSWORD`, live Razorpay credentials (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`), optional Cloudinary keys (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`), and optional Resend email key (`RESEND_API_KEY`, `EMAIL_FROM`) for password reset emails. `backend/.env` is ignored by Git and must never be committed.

Before accepting live orders, verify product pricing/inventory in the admin panel (`/admin/login`) and review shipping fees and Cash on Delivery settings in Store Settings. Online payment orders require valid Razorpay credentials.

## Supplied product image

The original product photograph is stored at `frontend/public/images/products/jeevan-shaili-dant-manjan.jpg` and is used by the homepage, catalog, product gallery, cart fallback, and admin product form.

## Validation

```bash
npm run build:frontend
npm run build:backend
```

With MongoDB configured, initialize only missing catalog/admin/settings records:

```bash
npm run seed:backend
```
