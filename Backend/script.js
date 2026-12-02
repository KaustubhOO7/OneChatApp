const FRONTEND_URL =
  process.env.NODE_ENV === "prod"
    ? process.env.PROD_FRONTEND_URL
    : process.env.DEV_FRONTEND_URL;

export default FRONTEND_URL;
