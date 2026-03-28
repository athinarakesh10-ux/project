const { v2: cloudinary } = require('cloudinary');

const requiredEnvVars = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];

const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingEnvVars.length === 0) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const isCloudinaryConfigured = () => missingEnvVars.length === 0;

const assertCloudinaryConfigured = () => {
  if (!isCloudinaryConfigured()) {
    const error = new Error(
      `Cloudinary is not fully configured. Missing environment variables: ${missingEnvVars.join(', ')}`
    );
    error.statusCode = 500;
    throw error;
  }
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  assertCloudinaryConfigured,
};
