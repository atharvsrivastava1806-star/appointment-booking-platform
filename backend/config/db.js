const mongoose = require("mongoose");

const cache = global.__appointmentMongoCache || (global.__appointmentMongoCache = {
  promise: null
});

const getMongoUri = () => {
  const uri = (process.env.MONGODB_URI || "").trim();

  if (!uri || uri.includes("*") || uri.includes("your_")) {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
      const error = new Error("MONGODB_URI must be configured outside local development.");
      error.name = "ConfigurationError";
      error.code = "MONGODB_URI_MISSING";
      throw error;
    }

    return "mongodb://127.0.0.1:27017/appointment_platform";
  }

  return uri;
};

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!cache.promise) {
    const connectionPromise = Promise.resolve()
      .then(() => mongoose.connect(getMongoUri(), {
        serverSelectionTimeoutMS: 15000
      }))
      .then((instance) => {
        if (instance.connection.readyState !== 1) {
          const error = new Error("MongoDB connection did not reach the connected state.");
          error.name = "ConnectionStateError";
          error.code = "MONGODB_NOT_CONNECTED";
          throw error;
        }
        if (cache.promise === connectionPromise) {
          cache.promise = null;
        }
        console.info("MongoDB connection established", { status: "connected" });
        return instance.connection;
      })
      .catch((error) => {
        if (cache.promise === connectionPromise) {
          cache.promise = null;
        }
        console.error("MongoDB connection failed", {
          status: "disconnected",
          errorName: error.name || "Error",
          errorCode: error.code || null
        });
        throw error;
      });

    cache.promise = connectionPromise;
  }

  return cache.promise;
};

module.exports = connectDB;