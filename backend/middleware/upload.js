import multer from 'multer';

const ALLOWED_FILE_TYPES = [
  {
    label: 'PDF',
    mime: 'application/pdf',
    regex: /^application\/pdf$/,
  },
  {
    label: 'Image',
    mime: 'image/*',
    regex: /^image\/.+$/,
  },
  {
    label: 'Text',
    mime: 'text/plain',
    regex: /^text\/plain$/,
  },
];

const fileFilter = (req, file, cb) => {
  const { mimetype } = file;

  const isAllowed = ALLOWED_FILE_TYPES.some(({ regex }) => regex.test(mimetype));

  if (isAllowed) {
    cb(null, true);
  } else {
    cb(new Error(`Only ${ALLOWED_FILE_TYPES.map((t) => t.mime).join(', ')} files are allowed`), false);
  }
};

export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

export const uploadWithThumbnail = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'file') {
      fileFilter(req, file, cb);
    } else if (file.fieldname === 'thumbnail') {
      if (/^image\/(jpeg|png)$/.test(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Thumbnail must be JPEG or PNG'), false);
      }
    } else {
      cb(new Error('Unexpected field'), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 },
});
