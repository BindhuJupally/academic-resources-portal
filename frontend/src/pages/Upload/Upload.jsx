import './Upload.css';
import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { pdfjs } from 'react-pdf';
import { CloseOutlined } from '@ant-design/icons';
import html2canvas from 'html2canvas';
import Button from '../../components/Button';
import FilePreview from '../../components/FilePreview';
import SearchableSelect from '../../components/SearchableSelect';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const serverUrl = process.env.REACT_APP_SERVER_URL;

const Upload = () => {
  const navigate = useNavigate();
  const { loggedIn, user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [thumbnailBlob, setThumbnailBlob] = useState(null);
  const [thumbnailUrl, setThumbnailUrl] = useState(null);
  const [isPreviewReady, setIsPreviewReady] = useState(false);
  const [metadata, setMetadata] = useState({
    regulation: [],
    academicYear: [],
    branch: [],
    course: [],
    examination: [],
    paperType: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const hiddenPreviewRef = useRef(null);

  // Fallback hardcoded values for when API fails
  const FALLBACK_VALUES = {
    regulation: [
      { id: 'r1', value: 'R22' },
      { id: 'r2', value: 'BH23' },
    ],
    branch: [
      { id: 'b1', value: 'CSE' },
      { id: 'b2', value: 'CSE(AIML)' },
      { id: 'b3', value: 'IT' },
      { id: 'b4', value: 'ECE' },
      { id: 'b5', value: 'EEE' },
    ],
    examination: [
      { id: 'e1', value: 'Mid 1' },
      { id: 'e2', value: 'Mid 2' },
      { id: 'e3', value: 'End Semester' },
      { id: 'e4', value: 'Supply' },
    ],
    paperType: [
      { id: 'p1', value: 'Subjective' },
      { id: 'p2', value: 'Objective' },
    ],
    course: [
      { id: 'c1', value: 'Design Analysis of Algorithms' },
      { id: 'c2', value: 'Full Stack Development' },
      { id: 'c3', value: 'Matrices & Calculus' },
      { id: 'c4', value: 'Programming for Problem Solving' },
      { id: 'c5', value: 'Operating Systems' },
      { id: 'c6', value: 'Software Engineering' },
    ],
  };

  const fetchMetadata = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.get(`${serverUrl}/api/metadata`);

      const currentYear = new Date().getFullYear();
      const dynamicAcademicYears = [];
      for (let y = currentYear; y >= 2012; y--) {
        dynamicAcademicYears.push({ id: `auto-${y}`, value: `${y}-${y + 1}` });
      }

      setMetadata({
        regulation: data.regulation || FALLBACK_VALUES.regulation,
        academicYear: dynamicAcademicYears,
        branch: data.branch || FALLBACK_VALUES.branch,
        course: data.course || FALLBACK_VALUES.course,
        examination: data.examination || FALLBACK_VALUES.examination,
        paperType: data.paperType || FALLBACK_VALUES.paperType,
      });
    } catch (err) {
      console.error('Failed to fetch metadata:', err);
      setError('Failed to load filter options. Using default values.');
      // Use fallback values if API fails
      const currentYear = new Date().getFullYear();
      const dynamicAcademicYears = [];
      for (let y = currentYear; y >= 2012; y--) {
        dynamicAcademicYears.push({ id: `auto-${y}`, value: `${y}-${y + 1}` });
      }
      setMetadata({
        regulation: FALLBACK_VALUES.regulation,
        academicYear: dynamicAcademicYears,
        branch: FALLBACK_VALUES.branch,
        course: FALLBACK_VALUES.course,
        examination: FALLBACK_VALUES.examination,
        paperType: FALLBACK_VALUES.paperType,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetadata();
  }, []);

  const handleAddMetadata = async (type, value) => {
    if (!value || value.trim() === '') {
      alert('Please enter a value');
      return;
    }
    try {
      await axios.post(
        `${serverUrl}/api/metadata`,
        { type, value: value.trim() },
        { withCredentials: true }
      );
      await fetchMetadata();
    } catch (err) {
      alert('Failed to add: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEditMetadata = async (type, id, newValue) => {
    if (!newValue || newValue.trim() === '') {
      alert('Please enter a value');
      return;
    }
    try {
      await axios.put(
        `${serverUrl}/api/metadata/${type}/${id}`,
        { value: newValue.trim() },
        { withCredentials: true }
      );
      await fetchMetadata();
    } catch (err) {
      alert('Failed to update: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteMetadata = async (type, id) => {
    if (!window.confirm('Are you sure you want to delete this option?')) return;
    try {
      await axios.delete(
        `${serverUrl}/api/metadata/${type}/${id}`,
        { withCredentials: true }
      );
      await fetchMetadata();
      alert('Option deleted successfully');
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      const usageCount = err.response?.data?.usageCount;

      if (usageCount > 0) {
        alert(`Cannot delete: ${usageCount} paper(s) use this option.\n\nPlease delete those papers first.`);
      } else {
        alert('Failed to delete: ' + errorMsg);
      }
    }
  };

  const ALLOWED_FILE_TYPES = [
    {
      label: 'PDF',
      regex: /^application\/pdf$/,
      extension: 'application/pdf',
    },
    {
      label: 'Image',
      regex: /^image\/.+$/,
      extension: 'image/*',
    },
    {
      label: 'Text',
      regex: /^text\/plain$/,
      extension: 'text/plain',
    },
  ];

  const generateThumbnail = async (element) => {
    try {
      const canvas = await html2canvas(element, {
        scale: 1,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
      });

      return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.7);
      });
    } catch (error) {
      console.error('Thumbnail generation failed:', error);
      return null;
    }
  };

  const handlePreviewReady = useCallback(async () => {
    console.log('Preview rendering complete, generating thumbnail...');
    setIsPreviewReady(true);

    // Small delay to ensure rendering is complete
    await new Promise((resolve) => setTimeout(resolve, 200));

    // Generate thumbnail from fixed 300x400 hidden container
    const hiddenElement = hiddenPreviewRef.current;
    if (hiddenElement) {
      const thumb = await generateThumbnail(hiddenElement);
      console.log({ thumb, hiddenElement });
      setThumbnailBlob(thumb);

      // Also create a preview URL for display
      if (thumb) {
        const url = URL.createObjectURL(thumb);
        setThumbnailUrl(url);
      }
    }
  }, []);

  const handleFile = (selectedFile) => {
    console.log({ selectedFile });

    if (selectedFile && !ALLOWED_FILE_TYPES.find((type) => type.regex.test(selectedFile.type))) {
      alert(`Only ${ALLOWED_FILE_TYPES.map((type) => type.label).join(', ')} files are allowed`);
      return;
    }
    setFile(selectedFile);
    setThumbnailBlob(null);
    setThumbnailUrl(null);
    setIsPreviewReady(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFile(droppedFile);
  };

  const handleRemoveFile = () => {
    if (thumbnailUrl) URL.revokeObjectURL(thumbnailUrl);
    setFile(null);
    setThumbnailBlob(null);
    setThumbnailUrl(null);
    setIsPreviewReady(false);
    document.getElementById('fileInput').value = '';
  };

  const handleUpload = async () => {
    console.log('handleUpload called');
    console.log('loggedIn state:', loggedIn);
    if (!loggedIn) return alert('Please login to upload');
    if (!file) return alert('Please select a file');

    const formEl = document.getElementById('uploadForm');
    const data = new FormData(formEl);

    // Validation: Check if all fields are filled
    const formValues = Object.fromEntries(data.entries());
    const requiredFields = ['regulation', 'academicYear', 'branch', 'course', 'examination', 'paperType'];

    for (const field of requiredFields) {
      if (!formValues[field] || formValues[field].trim() === '') {
        const fieldLabel = field.replace(/([A-Z])/g, ' $1').toLowerCase().trim();
        return alert(`Please select a value for ${fieldLabel}`);
      }
    }

    data.append('file', file);

    if (thumbnailBlob) {
      console.log('Appending thumbnail to upload');
      data.append('thumbnail', thumbnailBlob, 'thumbnail.jpg');
    }

    try {
      await axios.post(`${serverUrl}/api/upload`, data, {
        withCredentials: true,
      });
      alert('Upload successful');

      navigate('/search');
    } catch (err) {
      console.error('Upload error in frontend:', err);
      alert('Upload failed');
    }
  };

  return (
    <main className="container">
      <div className="upload-container">
        <div
          className={`upload-box ${isDragging ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            type="file"
            accept="application/pdf,image/*,text/plain"
            hidden
            id="fileInput"
            onChange={(e) => handleFile(e.target.files[0])}
          />
          {file ? (
            <>
              {/* Hidden container for consistent thumbnail generation (300x400px) */}
              <div
                ref={hiddenPreviewRef}
                style={{
                  position: 'fixed',
                  top: '-9999px',
                  left: '-9999px',
                  width: '600px',
                  height: '800px',
                  overflow: 'hidden',
                  backgroundColor: '#ffffff',
                }}
              >
                <FilePreview file={file} onRenderComplete={handlePreviewReady} />
              </div>

              {/* Visible preview with thumbnail or loading state */}
              <div className="file-preview">
                {thumbnailUrl ? (
                  <img src={thumbnailUrl} alt="Preview" className="image-preview" />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                    <span>Generating preview...</span>
                  </div>
                )}
                <div className="file-info-overlay">
                  <span className="file-name">{file.name}</span>
                  <CloseOutlined className="remove-icon" onClick={handleRemoveFile} />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="upload-icon">+</div>
              <p>Drag and drop files here</p>
              <Button variant="primary" onClick={() => document.getElementById('fileInput').click()}>
                Browse
              </Button>
            </>
          )}
        </div>

        <form id="uploadForm" className="upload-fields">
          {error && <div style={{ color: '#ff6b6b', marginBottom: '10px' }}>{error}</div>}

          <div className="form-item">
            <label>Regulation</label>
            <SearchableSelect
              name="regulation"
              options={metadata.regulation}
              placeholder="Select Regulation"
              isAdmin={isAdmin}
              fieldType="regulation"
              onAdd={(val) => handleAddMetadata('regulation', val)}
              onEdit={handleEditMetadata}
              onDelete={handleDeleteMetadata}
            />
          </div>

          <div className="form-item">
            <label>Academic Year</label>
            <SearchableSelect
              name="academicYear"
              options={metadata.academicYear}
              placeholder="Select Academic Year"
              isAdmin={false}
            />
          </div>

          <div className="form-item">
            <label>Branch</label>
            <SearchableSelect
              name="branch"
              options={metadata.branch}
              placeholder="Select Branch"
              isAdmin={isAdmin}
              fieldType="branch"
              onAdd={(val) => handleAddMetadata('branch', val)}
              onEdit={handleEditMetadata}
              onDelete={handleDeleteMetadata}
            />
          </div>

          <div className="form-item">
            <label>Course</label>
            <SearchableSelect
              name="course"
              options={metadata.course}
              placeholder="Select Course"
              isAdmin={isAdmin}
              fieldType="course"
              onAdd={(val) => handleAddMetadata('course', val)}
              onEdit={handleEditMetadata}
              onDelete={handleDeleteMetadata}
            />
          </div>

          <div className="form-item">
            <label>Examination</label>
            <SearchableSelect
              name="examination"
              options={metadata.examination}
              placeholder="Select Examination"
              isAdmin={isAdmin}
              fieldType="examination"
              onAdd={(val) => handleAddMetadata('examination', val)}
              onEdit={handleEditMetadata}
              onDelete={handleDeleteMetadata}
            />
          </div>

          <div className="form-item">
            <label>Paper Type</label>
            <SearchableSelect
              name="paperType"
              options={metadata.paperType}
              placeholder="Select Paper Type"
              isAdmin={isAdmin}
              fieldType="paperType"
              onAdd={(val) => handleAddMetadata('paperType', val)}
              onEdit={handleEditMetadata}
              onDelete={handleDeleteMetadata}
            />
          </div>
        </form>
      </div>

      <div className="upload-action">
        <Button variant="primary" onClick={handleUpload}>
          Upload
        </Button>
      </div>
    </main>
  );
};

export default Upload;
