module.exports = {
  apps: [
    {
      name: "kolel_phone-3008",
      script: "./index.js",
      watch: false,
      max_memory_restart: "2G",
      node_args: "--max-old-space-size=2048",
      env: {
        NODE_OPTIONS: "--no-deprecation",
        NODE_ENV: "production"
      },
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      error_file: "./logs/errors.log",
      out_file: "./logs/out.log",
      time: true,
      autorestart: true,
      exp_backoff_restart_delay: 500,
      restart_delay: 2000
    }
  ]
};
