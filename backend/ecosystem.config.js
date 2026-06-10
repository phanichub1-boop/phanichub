module.exports = {
  apps: [
    {
      name: 'phanichub-backend',
      script: 'server.js',
      cwd: __dirname,
      env: {
        NODE_ENV: 'production',
        DB_TYPE: process.env.DB_TYPE || 'excel',
        EXCEL_DB_FILE: process.env.EXCEL_DB_FILE || './localdb.xlsx',
        JWT_SECRET: process.env.JWT_SECRET || 'change-me'
      }
    }
  ]
};
