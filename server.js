require("dotenv").config();
// Importing necessary libraries and modules
const mongoose = require("mongoose"); // MongoDB ODM library
const express = require("express"); // Express.js web framework

const session = require("express-session");

// Creating an instance of the Express application
const app = express();

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: { maxAge: 1000 * 60 * 30 }, // 30 minutes
  }),
);

// Setting the port number for the server
const port = process.env.PORT || 4000;

// MongoDB connection URI and database name
const uri = process.env.MONGO_URI;

mongoose.connect(uri, { dbName: "userDB" });

// Parse JSON bodies (what React will send with fetch/axios)
app.use(express.json());

// Parse URL-encoded form bodies (only needed for plain HTML forms)
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  console.log(req.method, req.originalUrl);
  next();
});
app.use("/api", require("./routes/Users")); // /api/login, /api/add_user, ...
app.use("/api/records", require("./routes/Records"));
// Starting the server and listening on the specified port
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
