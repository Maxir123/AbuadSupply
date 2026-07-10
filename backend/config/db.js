const mongoose = require('mongoose')
const dns = require('node:dns')

// TEMPORARY WORKAROUND: Fix local Node.js DNS resolver issue on Windows causing MongoDB Atlas connection failures.
// This forces Node to use reliable public DNS servers instead of the local loopback resolver.
// It will not affect production or non-Windows deployments.
if (process.platform === 'win32' && process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI)

    console.log(`MongoDB Connected: ${conn.connection.host}`.cyan.underline)
  } catch (error) {
    console.log(error)
    process.exit(1)
  }
}

module.exports = connectDB
