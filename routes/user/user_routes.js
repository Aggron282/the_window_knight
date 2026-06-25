var express = require("express");
var router = express.Router();
var path = require("path");
const {check,body} = require("express-validator");

var userController = require("./../../controllers/user/userController.js")
var adminController = require("./../../controllers/admin/admin_controller.js")
var prospectController = require("./../../controllers/admin/prospect_controller.js")

var userToOwnerController = require("./../../controllers/admin/user_to_owner_controller.js")
var rootDir = require("./../../util/path.js")

// Get Home Page
router.get("/",userController.GetHomePage);

router.get("/quoter",userController.GetQuoterPage);

// Get About Page
router.get("/about",userController.GetAboutUsPage);

router.get("/api/instagram-posts", userController.GetInstagramPosts);
// Get Schedule Page
router.get("/schedule",userController.GetSchedulePage);

// Get Contact Page
router.get("/contact_us",userController.GetContactUsPage);
router.get("/gallery",userController.GetGalleryPage);

router.get("/window-cleaning/scottsdale",userController.GetPlacesPage);
router.get("/window-cleaning/gilbert",userController.GetGilbertPage);
router.get("/window-cleaning/chandler",userController.GetChandlerPage);
router.get("/window-cleaning/tempe",userController.GetTempePage);
router.get("/window-cleaning/phoenix",userController.GetPhoenixPage);
router.get("/window-cleaning/mesa",userController.GetMesaPage);
router.get("/window-cleaning/arcadia",userController.GetArcadiaPage);
router.get("/window-cleaning/north-scottsdale",userController.GetNorthScottsdalePage);
router.post("/get_my_quote",check("email").isEmail().normalizeEmail(),userController.RecieveQuote)
// User Posts to Admin
router.post("/admin/subscribe",check("email").isEmail().normalizeEmail(),userToOwnerController.Subscribe)
router.get("/blogs",userController.GetBlogPage);
router.get("/blog/:_id",userController.GetBlogDetailPage);
router.post("/api/quoter",check("email").isEmail().normalizeEmail(),prospectController.HandleQuote)

router.post("/api/subscribe",
check("name").isLength({min:1}),
check("phone").isLength({min:4}),
check("email").isEmail().normalizeEmail()
,adminController.SubscribeUser)

// Exit Modals
router.post("/exit",userController.ExitOutOfModal);

module.exports = router;
