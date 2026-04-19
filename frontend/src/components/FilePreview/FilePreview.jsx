import { useEffect, useState } from 'react';
import { Document, Page } from 'react-pdf';
import './FilePreview.css';

/**
 * Text file preview component
 */
const TextPreview = ({ file, onRenderComplete }) => {
  const [content, setContent] = useState('');

  useEffect(() => {
    const reader = new FileReader();

    reader.onload = (e) => {
      setContent(e.target.result);
    };

    reader.readAsText(file);

    return () => reader.abort();
  }, [file]);

  useEffect(() => {
    if (content && onRenderComplete) {
      onRenderComplete();
    }
  }, [content, onRenderComplete]);

  return <pre className="txt-doc">{content}</pre>;
};

const FILE_TYPES = [
  {
    label: 'PDF',
    regex: /^application\/pdf$/,
    render: (file, onRenderComplete) => (
      <Document
        file={file}
        className="pdf-doc"
        onLoadSuccess={() => {
          // Add timeout buffer for canvas painting
          setTimeout(() => onRenderComplete?.(), 100);
        }}
      >
        <Page pageNumber={1} height={400} renderAnnotationLayer={false} renderTextLayer={false} className="pdf-page" />
      </Document>
    ),
  },
  {
    label: 'Image',
    regex: /^image\/.+$/,
    render: (file, onRenderComplete) => (
      <img
        src={URL.createObjectURL(file)}
        alt={file.name}
        className="image-preview"
        onLoad={() => onRenderComplete?.()}
      />
    ),
  },
  {
    label: 'Text',
    regex: /^text\/plain$/,
    render: (file, onRenderComplete) => <TextPreview file={file} onRenderComplete={onRenderComplete} />,
  },
];

const FilePreview = ({ file, onRenderComplete }) => {
  if (!file) return null;

  const matchedType = FILE_TYPES.find(({ regex }) => regex.test(file.type));

  if (!matchedType) {
    return <div>Unsupported file type</div>;
  }

  return matchedType.render(file, onRenderComplete);
};

export default FilePreview;
