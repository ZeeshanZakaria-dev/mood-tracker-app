require('dotenv').config();
const { FirestoreAdminClient } = require('@google-cloud/firestore').v1;
const { Storage } = require('@google-cloud/storage');
const { BlobServiceClient } = require('@azure/storage-blob');

// --- Configuration ---
// Google Cloud
const GCLOUD_PROJECT_ID = process.env.GCLOUD_PROJECT_ID;
const GCS_BUCKET_NAME = process.env.GCS_BUCKET_NAME; // Bucket to store Firestore export

// Azure
const AZURE_STORAGE_CONNECTION_STRING = process.env.AZURE_STORAGE_CONNECTION_STRING;
const AZURE_CONTAINER_NAME = process.env.AZURE_CONTAINER_NAME;

// --- Clients ---
const firestoreAdminClient = new FirestoreAdminClient();
const gcs = new Storage();
const blobServiceClient = BlobServiceClient.fromConnectionString(AZURE_STORAGE_CONNECTION_STRING);
const containerClient = blobServiceClient.getContainerClient(AZURE_CONTAINER_NAME);

async function main() {
  try {
    console.log('Starting Firestore export...');

    const databasePath = firestoreAdminClient.databasePath(GCLOUD_PROJECT_ID, '(default)');
    const outputUriPrefix = `gs://${GCS_BUCKET_NAME}`;

    const [operation] = await firestoreAdminClient.exportDocuments({
      name: databasePath,
      outputUriPrefix,
      // Export all collections
      collectionIds: [],
    });

    const [response] = await operation.promise();
    console.log(`Firestore export completed. Output URI: ${response.outputUri}`);

    const exportPrefix = response.outputUri.replace(`gs://${GCS_BUCKET_NAME}/`, '');
    console.log(`Export prefix in GCS bucket: ${exportPrefix}`);

    console.log('Transferring backup from GCS to Azure Blob Storage...');

    const [files] = await gcs.bucket(GCS_BUCKET_NAME).getFiles({ prefix: exportPrefix });

    if (files.length === 0) {
      console.warn('No files found in the export directory. Nothing to transfer.');
      return;
    }

    for (const file of files) {
      console.log(`Processing file: ${file.name}`);
      const blobName = file.name; // Use the same path/name in Azure
      const blockBlobClient = containerClient.getBlockBlobClient(blobName);

      const gcsReadStream = file.createReadStream();
      
      await blockBlobClient.uploadStream(gcsReadStream, undefined, undefined, {
        blobHTTPHeaders: { blobContentType: file.metadata.contentType }
      });

      console.log(`Successfully uploaded ${blobName} to Azure.`);
    }

    console.log('Backup transfer to Azure completed successfully.');

  } catch (error) {
    console.error('An error occurred during the backup process:', error);
    process.exit(1);
  }
}

main();