var express = require("express");
var path = require("path");
var rootDir = require("./../../util/path.js");
const utility = require("./user_utlity.js");
const nodemailer = require("nodemailer");

const Gallery = require("./../../config/gallery.js");
const Schedule = require("./../../data/schedule.js");
const Pricing = require("./../../config/pricing.js");
const Clients = require("./../../config/clients.js");
const ShowcaseHeadings = require("./../../config/showcase_headings.js");
const Values = require("./../../config/values.js");
const Steps = require("./../../config/steps.js");
const Blog = require("./../../models/blog.js");
const isLoaded = false;
const { detect } = require('detect-browser');

var modal = null;
var lock = false;


require("dotenv").config();
const axios = require("axios");

let instagramCache = {
  posts: [],
  lastFetched: 0
};

const GetInstagramPosts = async (req, res, next) => {
  try {
    const now = Date.now();
    const cacheTime = 1000 * 60 * 60 * 6; // 6 hours

    if (instagramCache.posts.length && now - instagramCache.lastFetched < cacheTime) {
      return res.json(instagramCache.posts);
    }

    const fields = [
      "id",
      "caption",
      "media_type",
      "media_url",
      "thumbnail_url",
      "permalink",
      "timestamp",
      "like_count",
      "comments_count"
    ].join(",");

    const { data } = await axios.get(
      `https://graph.facebook.com/v22.0/${process.env.IG_USER_ID}/media`,
      {
        params: {
          fields,
          limit: 20,
          access_token: process.env.IG_ACCESS_TOKEN
        }
      }
    );

    const posts = data.data.map(post => ({
      id: post.id,
      caption: post.caption || "",
      type: post.media_type,
      image: post.media_type === "VIDEO" ? post.thumbnail_url : post.media_url,
      video: post.media_type === "VIDEO" ? post.media_url : null,
      link: post.permalink,
      likes: post.like_count || 0,
      comments: post.comments_count || 0,
      date: post.timestamp
    }));

    instagramCache = {
      posts,
      lastFetched: now
    };

    res.json(posts);
  } catch (err) {
    console.log("Instagram API Error:", err.response?.data || err.message);
    res.status(500).json({ message: "Could not load Instagram posts" });
  }
};

var data_rendered_to_page = {
    pageTitle:"",
    values:Values,
    active_path:"",
    lock:utility.returnLockClass(lock),
    modal:modal,
    clients:Clients,
    showcase:null,
    gallery:Gallery,
    schedule:null,
}

function returnData (title,path,index,css_path,req,schedule){

  var new_data = {...data_rendered_to_page};

  new_data.pageTitle = title;
  new_data.active_path = path;
  new_data.modal = modal
  new_data.schedule = schedule;
  new_data.lock = utility.returnLockClass(lock);
  new_data.showcase = ShowcaseHeadings[index];

  return new_data;

}

const GetSteps = (req,res,next) => {
  res.json(Steps);
}

const GetAboutUsPage = (req,res,next) => {

    var data = returnData("About Us","/about_us",1,"about.css",req);
    res.render(path.join(rootDir,"views","/user/about_us.ejs"),data);

}

const GetPlacesPage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);
      data.citySlug = "scottsdale";

      res.render(path.join(rootDir,"views","/user/places.ejs"),data);

}

const GetMesaPage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);
      data.citySlug = "mesa";

      res.render(path.join(rootDir,"views","/user/places.ejs"),data);

}

const GetGalleryPage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);

      res.render(path.join(rootDir,"views","/user/gallery.ejs"),data);

}



const GetArcadiaPage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);
      data.citySlug = "arcadia";

      res.render(path.join(rootDir,"views","/user/places.ejs"),data);

}

const GetChandlerPage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);
      data.citySlug = "chandler";

      res.render(path.join(rootDir,"views","/user/places.ejs"),data);

}



const GetTempePage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);
      data.citySlug = "tempe";

      res.render(path.join(rootDir,"views","/user/places.ejs"),data);

}


const GetPhoenixPage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);
      data.citySlug = "phoenix";
      res.render(path.join(rootDir,"views","/user/places.ejs"),data);

}


const GetNorthScottsdalePage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);
      data.citySlug = "north-scottsdale";
      res.render(path.join(rootDir,"views","/user/places.ejs"),data);

}


const GetGilbertPage = (req,res,next) => {

      var data = returnData("About Us","/about_us",1,"about.css",req);
      data.citySlug = "gilbert";
      res.render(path.join(rootDir,"views","/user/places.ejs"),data);

}

const GetQuoterPage = (req,res,next) => {

    var data = returnData("Window Cleaning Quoter","/quoter",1,"about.css",req);
    res.render(path.join(rootDir,"views","/user/quoter.ejs"),data);

}

const GetBlogPage = (req,res,next) => {

    var data = returnData("Window Washing 101","/blog",1,"blogs.css",req);
    res.render(path.join(rootDir,"views","/user/blogs.ejs"),data);

}

const GetBlogDetailPage = async (req,res,next) => {

    var _id = req.params._id;
    var blog = await Blog.findOne({_id:_id});
    var relatedBlogs = await Blog.find({});
    // console.log(blog.style)
    console.log(blog)
    res.render(path.join(rootDir,"views","/user/blog_detail.ejs"), { blog: { ...blog._doc, body: blog.body }, relatedBlogs });

}

const ExitOutOfModal = (req,res,next) => {

    var url = req.body;

    modal = null;
    lock = null;

    url.key.replace(' ', '');
    res.redirect(url.key);

}

const GetSchedulePage = (req,res,next)=>{

  var data = returnData("Schedule Online","/schedule",3,"quote.css",req);

  res.render(path.join(rootDir,"views","/user/schedule.ejs"),data);

}

const GetScheduleData = async(req,res,next) =>{

  var data = req.body;
  var quote = new Schedule(data.name,data.address,0,null,null,data.small,data.medium,data.large,data.screens);

  quote.save();

}

const GetHomePage = (req,res,next)=>{

   var data = returnData("Home","/",0,"home.css",req);
   res.render(path.join(rootDir,"views","/user/index.ejs"),data);

}

const GetContactUsPage = (req,res,next)=>{

  var data = returnData("Contact Us","/contact_us",2,"contact.css",req);

  res.render(path.join(rootDir,"views","/user/contact_us.ejs"),data);

}


const RecieveQuote = async (req, res) => {
  try {
    const {
      service,
      firstName,
      lastName,
      email,
      phone,
      address,
      message
    } = req.body;

    if (!service || !firstName || !lastName || !email || !phone || !address || !message) {
      return res.status(400).json({
        success: false,
        message: "Please fill out every field."
      });
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD
      }
    });

    const fullName = `${firstName} ${lastName}`;

    await transporter.sendMail({
      from: `"The Window Knight" <${process.env.SMTP_EMAIL}>`,
      to: process.env.SMTP_EMAIL,
      subject: `NEW QUOTE REQUEST - ${fullName}`,
      html: `
        <div style="font-family:Arial,sans-serif;background:#0b0f14;color:#fff;padding:30px;">
          <h1 style="font-size:34px;color:#d4af37;margin-bottom:20px;">NEW QUOTE</h1>

          <div style="background:#151b22;padding:20px;border-radius:12px;">
            <p><strong>Service:</strong> ${service}</p>
            <p><strong>Name:</strong> ${fullName}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Phone:</strong> ${phone}</p>
            <p><strong>Address:</strong> ${address}</p>
            <p><strong>Message:</strong></p>
            <p>${message}</p>
          </div>
        </div>
      `
    });

    await transporter.sendMail({
      from: `"The Window Knight" <${process.env.SMTP_EMAIL}>`,
      to: email,
      subject: "We received your window cleaning quote request",
      html: `
        <div style="font-family:Arial,sans-serif;background:#f5f5f5;padding:30px;color:#111;">
          <div style="max-width:600px;margin:auto;background:white;border-radius:14px;overflow:hidden;">
            <div style="background:#0b0f14;color:white;padding:25px;text-align:center;">
              <h1 style="margin:0;color:#d4af37;">The Window Knight</h1>
              <p style="margin-top:8px;">Quote Request Received</p>
            </div>

            <div style="padding:25px;">
              <h2>Hi ${firstName},</h2>

              <p>
                Thank you for reaching out to The Window Knight.
                We received your quote request and will get back to you within
                <strong>8 hours</strong>.
              </p>

              <h3>Your Details</h3>
              <p><strong>Service:</strong> ${service}</p>
              <p><strong>Name:</strong> ${fullName}</p>
              <p><strong>Phone:</strong> ${phone}</p>
              <p><strong>Address:</strong> ${address}</p>
              <p><strong>Message:</strong> ${message}</p>

              <p style="margin-top:25px;">
                Best,<br>
                Marco<br>
                The Window Knight
              </p>
            </div>
          </div>
        </div>
      `
    });

    return res.status(200).json({
      success: true,
      message: "Quote request received."
    });

  } catch (error) {
    console.error("Quote form error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error. Please try again."
    });
  }
};


exports.GetBlogPage = GetBlogPage;
exports.GetBlogDetailPage = GetBlogDetailPage;
exports.GetAboutUsPage = GetAboutUsPage;
exports.GetSchedulePage = GetSchedulePage;
exports.GetSteps = GetSteps;
exports.ExitOutOfModal = ExitOutOfModal;
exports.GetScheduleData = GetScheduleData;
exports.GetHomePage = GetHomePage;
exports.GetContactUsPage = GetContactUsPage;
exports.GetQuoterPage = GetQuoterPage;
exports.GetPlacesPage = GetPlacesPage;
exports.GetPhoenixPage = GetPhoenixPage;
exports.GetNorthScottsdalePage = GetNorthScottsdalePage;
exports.GetTempePage = GetTempePage;
exports.GetChandlerPage = GetChandlerPage;
exports.GetMesaPage = GetMesaPage;
exports.GetArcadiaPage =GetArcadiaPage;
exports.RecieveQuote = RecieveQuote;

exports.GetGilbertPage = GetGilbertPage;
exports.GetGalleryPage = GetGalleryPage;
exports.GetInstagramPosts = GetInstagramPosts;
