var express = require("express");
var router = express.Router();
var path = require("path");
var {check} = require("express-validator")
const Job = require("./../../models/jobs.js");

var rootDir = require("./../../util/path.js")
var adminController = require("./../../controllers/admin/admin_controller.js");
var authController = require("./../../controllers/admin/auth_controller.js");
var laborController = require("./../../controllers/admin/labor_controller.js");
var metaController = require("./../../controllers/admin/meta_controller.js");
var aiController = require("./../../controllers/admin/ai_controller.js");
var prospectController = require("./../../controllers/admin/prospect_controller.js");
var emailerController = require("./../../controllers/admin/email_controller.js");
var userToOwnerController = require("./../../controllers/admin/user_to_owner_controller.js");

var CheckAuth = require("./../../util/isAuth.js").CheckAuth;

const multer = require("multer");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // your folder
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext).replace(/\s+/g, '-');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({ storage });

// Get Home Page
router.get("/admin",CheckAuth,adminController.GetIndexPage);


router.put("/admin/jobs/status/:id", adminController.MarkJobStatus);
router.post("/auth/login",authController.Login);
router.post("/admin/auth/forgot",authController.ForgotKey);
router.get("/admin/blogger",CheckAuth,adminController.GetBlogPage);
router.post("/admin/blogger/ai-generate", CheckAuth, aiController.AIGenerateBlog);
router.post("/admin/prospect/add", CheckAuth, prospectController.AddProspect);
router.get("/admin/prospect/", CheckAuth, prospectController.GetProspectPage);
router.get("/admin/jobs/", CheckAuth, adminController.GetJobsPage);
router.get("/admin/clients", adminController.GetClientPage);
router.post("/admin/blogger/ai-generate", CheckAuth, aiController.AIGenerateBlog);
router.put("/admin/prospect/:id",prospectController.EditProspect);
router.get("/admin/emailer/", CheckAuth, emailerController.GetEmailerPage);
router.post("/admin/emailer", upload.single("cover"), CheckAuth, emailerController.AddTemplate);
router.put("/admin/emailer/:id",  upload.single("cover"),CheckAuth, emailerController.EditTemplate);
router.get("/admin/jobs/data", async (req, res) => {
  try {
    const jobs = await Job.find().sort({ date: 1 });
    res.json(jobs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load jobs" });
  }
});

router.post("/admin/emailer/send",CheckAuth, aiController.AIGenerateAndSendEmails);

router.delete("/admin/prospect/:id", prospectController.DeleteProspect);
router.post("/admin/blogger/add", CheckAuth, upload.fields([
  { name: 'cover', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), adminController.PostBlog);

router.post("/admin/blogger/delete/:id",CheckAuth,adminController.PostBlog);
router.post("/admin/jobs/data", adminController.PostJobs);
router.get("/admin/clients", adminController.GetClientPage);
router.get("/admin/jobs/data/:id", adminController.GetOneJobData)
router.put("/admin/jobs/data/:id", adminController.UpdateJobs);
router.delete("/admin/jobs/data/:id", adminController.DeleteJobs);

// =======================
// JOB VISIT ROUTES
// =======================

router.get("/admin/visits/range", adminController.GetVisitsRange);

router.get("/admin/visits/:id", async (req, res) => {
  try {
    const visit = await JobVisit.findById(req.params.id).populate("jobId");
    if (!visit) return res.status(404).json({ message: "Visit not found" });
    res.json(visit);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/admin/visits/by-job/:jobId", async (req, res) => {
  try {
    const visits = await JobVisit.find({ jobId: req.params.jobId }).populate("jobId");
    res.json(visits);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/admin/visits/:id", async (req, res) => {
  try {
    const visit = await JobVisit.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(visit);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete("/admin/visits/:id", async (req, res) => {
  try {
    await JobVisit.findByIdAndDelete(req.params.id);
    res.json({ message: "Visit deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/auth/login",authController.GetLoginPage);

// Meta Routes (Change)
module.exports = router;
