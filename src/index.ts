import express, { Application } from "express";
import { ApolloServer } from "apollo-server-express";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import { typeDefs } from "./typeDefs/schema.js";
import resolvers from "./resolvers/index.js";
import { authMiddleware } from "./middleware/auth.js";
import jwt from "jsonwebtoken";
import { User } from "./models/User.js";

// Load environment variables
dotenv.config();

const startServer = async () => {
  const app: any = express();

  // Connect to MongoDB
  await connectDB();

  // Initialize Apollo Server
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: async ({ req }) => {
      try {
        const authHeader = req.headers.authorization || "";
        if (!authHeader.startsWith("Bearer ")) {
          return { user: null };
        }

        const token = authHeader.split(" ")[1];
        const secret = process.env.JWT_SECRET;
        if (!secret) throw new Error("JWT_SECRET is not defined");

        const decoded: any = jwt.verify(token, secret);

        const user = await User.findById(decoded.userId);
        return { user };
      } catch (err: any) {
        console.log("❌ Error in context:", err.message);
        return { user: null };
      }
    },
  });

  // Start Apollo Server
  await server.start();

  // Auth middleware (optional)
  app.use(authMiddleware);

  // Apply Apollo middleware to Express
  server.applyMiddleware({ app, path: "/graphql" });

  // Start server
  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log("✅ MongoDB connected successfully!");
    console.log(
      `🚀 Server running at http://localhost:${PORT}${server.graphqlPath}`
    );
  });
};

// Start everything
startServer().catch((err) => {
  console.error("❌ Server startup failed:", err);
});
