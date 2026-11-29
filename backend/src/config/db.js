const mongoose = require("mongoose");

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error("MONGO_URI is missing from the environment variables");
  }

  try {
    const connection = await mongoose.connect(mongoUri, {
      dbName: "shopora",
      serverSelectionTimeoutMS: 10000,
    });

    console.log(
      `MongoDB Atlas connected successfully: ${connection.connection.host}/${connection.connection.name}`
    );

    return connection;
  } catch (error) {
    console.error(`MongoDB Atlas connection failed: ${error.message}`);
    throw error;
  }
};

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB Atlas disconnected");
});

mongoose.connection.on("error", (error) => {
  console.error(`MongoDB Atlas connection error: ${error.message}`);
});

module.exports = connectDB;
