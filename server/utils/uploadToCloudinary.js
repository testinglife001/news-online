// 📁 utils/uploadToCloudinary.js
const cloudinary = require("../config/cloudinary");

exports.uploadImage = async (file) => {
  const res = await cloudinary.uploader.upload(file.path, {
    folder: "bbc-news"
  });
  return res.secure_url;
};
