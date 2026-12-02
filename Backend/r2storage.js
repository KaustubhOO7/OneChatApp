import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.R2ENDPOINT,
  credentials: {
    accessKeyId: process.env.ACCESSKEYID,
    secretAccessKey: process.env.SECRETACCESSKEY,
  },
});

export async function saveImage(key, image) {
  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.BUCKET,
        Key: key,
        Body: image,
        ContentType: "image/jpeg",
      }),
    );

    return true;
  } catch (error) {
    console.log("File Upload Error", error.message);
  }
}

export async function getImage(key) {
  try {
    const response = await s3.send(
      new GetObjectCommand({
        Bucket: process.env.BUCKET,
        Key: key,
      }),
    );

    return response.Body;
  } catch (error) {
    console.log("File Get Error", error.message);
  }
}

export async function deleteImage(key) {
  try {
    const response = await s3.send(
      new DeleteObjectCommand({
        Bucket: process.env.BUCKET,
        Key: key,
      }),
    );
    return true;
  } catch (error) {
    console.log("File Delete Error", error.message);
  }
}
