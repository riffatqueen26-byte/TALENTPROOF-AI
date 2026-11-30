
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { createClient } = require("@supabase/supabase-js");

require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Supabase Connection
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY
);

app.use(helmet());
app.use(cors());
app.use(express.json());

// Home Route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to TALENTPROOF AI!",
    status: "Server is running"
  });
});

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "TALENTPROOF AI API is running successfully"
  });
});

// Get Skills from Supabase
app.get("/api/skills", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("skills")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      return res.status(500).json({
        status: "error",
        message: error.message
      });
    }

    res.json({
      status: "success",
      skills: data
    });

  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Unable to fetch skills"
    });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log("================================");
  console.log("TALENTPROOF AI server is running!");
  console.log(`Port: ${PORT}`);
  console.log(`URL: http://localhost:${PORT}`);
  console.log("Supabase configuration loaded");
  console.log("================================");
});
