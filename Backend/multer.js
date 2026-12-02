import multer from "multer";
import sharp from "sharp";

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else cb(new Error("File must be a type of Image !"), false);
  },
});

//upload.single() will return a function which accepts req,res and next
export const uploadImage = upload.single("image");

export function uploadImageAsync(req, res) {
  return new Promise((resolve, reject) => {
    uploadImage(req, res, async (error) => {
      if (error) {
        console.log(error.message);

        if (error.code === "LIMIT_FILE_SIZE") {
          return reject(new Error("File should be less than 2 MB !"));
        }

        return reject(new Error(error.message));
      }
      resolve();
    });
  });
}

export function imageResize(file) {
  return sharp(file)
    .resize(500, 500)
    .toFormat("jpeg")
    .jpeg({ quality: 100 })
    .toBuffer();
}
