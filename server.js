const days_constant = 7;
const seconds = 1000;
const minutes = 60 * seconds;
const hour = minutes * 60;
const days_unit = hour * 24;
const days_to_email = days_unit * days_constant
var countdown = days_constant;
const throttle_email = 2 * hour;


var fs  = require("fs");
var path = require("path");
var express = require("express");
var expressLayouts = require('express-ejs-layouts');
var user_routes = require("./routes/user/user_routes.js");
var admin_routes = require("./routes/admin/admin_routes.js");
var api_routes = require("./routes/api/api_routes.js");
var db = require("./util/database.js");
var bodyParser = require("body-parser");
var axios = require("axios");
var app = express();
var port = process.env.PORT || 3002;
var connection_name = require("./util/connnection_name.js");
var mongoose = require("mongoose");
var Owner = require("./models/owner.js");
var session = require("express-session");
var MongoDBStore = require('connect-mongodb-session')(session);
var admin_controller = require("./controllers/admin/admin_controller.js");

app.use(bodyParser.json());
app.set("view engine","ejs");

var StoreSession =  new MongoDBStore({
  uri:connection_name.session_name,
  collection:"session"
});

app.use(session({secret:"0gunio4tngvjnvjwnvjjvnirjwnvbirjnb",resave:false,saveUninitialized:false,store:StoreSession}));

app.use((req,res,next)=>{

  if(req.session.owner){

    Owner.findById(req.session.owner._id).then((owner)=>{
      req.owner = owner;
      next();
    });

  }
  else{
    req.owner = null;
    next();
  }

});

app.use(bodyParser.urlencoded({extended:true}));
app.use(express.static('public'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(user_routes);
app.use(api_routes);
app.use(admin_routes);

app.use((req, res, next) => {
  if (req.headers.host === 'thewindowknight.com') {
    return res.redirect(301, 'https://www.thewindowknight.com' + req.originalUrl);
  }
  next();
});

app.use((req, res, next) => {

  if (req.hostname.endsWith('herokuapp.com')) {
    return res.redirect(`https://www.thewindowknight.com${req.url}`);
  }

  next();

});

mongoose.connect(connection_name.connection_name).then((s)=>{

    setInterval(()=>{admin_controller.EmailNewKey(false)},days_to_email)
    setInterval(()=>{countdown - 1, 1000});

    app.listen(port,async()=>{
      require("dotenv").config();

      console.log(process.env.SENDGRID_API_KEY)
      console.log("App is Running");
    });

});

function CheckIfCanEmail(manual){

  if(!manual){
    return true;
  }

  if(countdown <= 0){
    countdown = throttle_email;
    return true;
  }else{
    return false;
  }

}

module.exports.CheckIfCanEmail = CheckIfCanEmail;
