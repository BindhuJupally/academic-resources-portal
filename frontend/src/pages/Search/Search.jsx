import './Search.css';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import ResourceCard from '../../components/ResourceCard';
import SearchableSelect from '../../components/SearchableSelect';
import { FolderOpenOutlined, QuestionCircleOutlined, LoadingOutlined } from '@ant-design/icons';
// import userProfile from '../Dashboard/userProfile.jpg';

const serverUrl = process.env.REACT_APP_SERVER_URL;

const Search = () => {
  const navigate = useNavigate();
  const { user, checkLoginState } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [showProfile, setShowProfile] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    regulation: '',
    academicYear: '',
    branch: '',
    course: '',
    examination: '',
    paperType: '',
    sort: 'uploadedTime',
    page: 1,
  });

  const [results, setResults] = useState(null);
  const [paginationData, setPaginationData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [metadataLoading, setMetadataLoading] = useState(true);
  const [metadataError, setMetadataError] = useState(null);
  const [metadata, setMetadata] = useState({
    regulation: [],
    academicYear: [],
    branch: [],
    course: [],
    examination: [],
    paperType: [],
  });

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
    setMetadataLoading(true);
    setMetadataError(null);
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
      setMetadataError('Failed to load filter options. Using default values.');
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
      setMetadataLoading(false);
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

  const handleSearch = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${serverUrl}/api/search`, {
        params: filters,
        withCredentials: true,
      });

      setResults(response.data.papers);
      setPaginationData({
        currentPage: response.data.currentPage,
        totalPages: response.data.totalPages,
        pageSize: response.data.pageSize,
        totalCount: response.data.totalCount,
      });
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (option) => {
    setFilters({ ...filters, sort: option, page: 1 });
  };

  useEffect(() => {
    handleSearch();
  }, []);

  useEffect(() => {
    handleSearch();
  }, [filters.page]);

  useEffect(() => {
    handleSearch();
  }, [filters.sort]);

  const handleRowClick = (paperId) => {
    window.open(`${serverUrl}/api/paper/${paperId}`);
  };

  const handleVote = (paperId, voteData) => {
    setResults((prev) => {
      const updatedResults = prev.map((paper) => (paper._id === paperId ? { ...paper, ...voteData } : paper));

      // Re-sort locally if sorting by votes or downvotes
      if (filters.sort === 'votes') {
        return [...updatedResults].sort(
          (a, b) => b.upvotes - a.upvotes || new Date(b.uploadedAt) - new Date(a.uploadedAt),
        );
      } else if (filters.sort === 'downvotes') {
        return [...updatedResults].sort(
          (a, b) => b.downvotes - a.downvotes || new Date(b.uploadedAt) - new Date(a.uploadedAt),
        );
      }

      return updatedResults;
    });
  };

  const handlePageChange = (newPage) => {
    setFilters({ ...filters, page: newPage });
  };

  const handlePageInputChange = (e) => {
    const value = e.target.value;
    if (value === '') return;

    const pageNum = parseInt(value, 10);
    if (isNaN(pageNum)) return;

    const totalPages = paginationData?.totalPages || 1;
    const newPage = Math.max(1, Math.min(pageNum, totalPages));

    if (newPage !== filters.page) {
      handlePageChange(newPage);
    }
  };

  return (
    <main className="container">
      <div className="search-filters">
        <div style={{ display: 'flex', gap: '10px' }}>
          <Button variant="filter" onClick={() => setShowFilters(true)}>
            ⚙️ Filters
          </Button>

          {results && results.length > 0 && (
            <select value={filters.sort} onChange={(e) => handleSort(e.target.value)} className="sort-select">
              <option value="uploadedTime">Sort by upload time</option>
              <option value="votes">Sort by votes</option>
              {user?.role === 'admin' && <option value="downvotes">Sort by downvotes</option>}
            </select>
          )}
        </div>

        {paginationData && paginationData.totalPages > 1 && (
          <div className="search-pagination-inline">
            <button
              className="pagination-arrow"
              disabled={paginationData.currentPage === 1}
              onClick={() => handlePageChange(paginationData.currentPage - 1)}
            >
              ←
            </button>
            <input
              type="number"
              min="1"
              max={paginationData.totalPages}
              value={filters.page}
              onChange={handlePageInputChange}
              className="page-input"
            />
            <span className="page-info">of {paginationData.totalPages}</span>
            <button
              className="pagination-arrow"
              disabled={paginationData.currentPage === paginationData.totalPages}
              onClick={() => handlePageChange(paginationData.currentPage + 1)}
            >
              →
            </button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="filters-modal-overlay" onClick={() => setShowFilters(false)}>
          <div className="filters-modal" onClick={(e) => e.stopPropagation()}>
            <div className="filters-modal-header">
              <h2>Search Filters</h2>
              <Button variant="close" onClick={() => setShowFilters(false)}>
                ✕
              </Button>
            </div>

            <div className="filters-modal-content">
              {metadataError && <div style={{ color: '#ff6b6b', marginBottom: '10px' }}>{metadataError}</div>}

              <div className="filter-group">
                <label>Regulation</label>
                <SearchableSelect
                  name="regulation"
                  options={metadata.regulation}
                  placeholder="Select Regulation"
                  defaultValue={filters.regulation}
                  isAdmin={isAdmin}
                  fieldType="regulation"
                  onChange={(val) => setFilters({ ...filters, regulation: val })}
                  onAdd={(val) => handleAddMetadata('regulation', val)}
                  onEdit={handleEditMetadata}
                  onDelete={handleDeleteMetadata}
                />
              </div>

              <div className="filter-group">
                <label>Academic Year</label>
                <SearchableSelect
                  name="academicYear"
                  options={metadata.academicYear}
                  placeholder="Select Academic Year"
                  defaultValue={filters.academicYear}
                  isAdmin={false}
                  onChange={(val) => setFilters({ ...filters, academicYear: val })}
                />
              </div>

              <div className="filter-group">
                <label>Branch</label>
                <SearchableSelect
                  name="branch"
                  options={metadata.branch}
                  placeholder="Select Branch"
                  defaultValue={filters.branch}
                  isAdmin={isAdmin}
                  fieldType="branch"
                  onChange={(val) => setFilters({ ...filters, branch: val })}
                  onAdd={(val) => handleAddMetadata('branch', val)}
                  onEdit={handleEditMetadata}
                  onDelete={handleDeleteMetadata}
                />
              </div>

              <div className="filter-group">
                <label>Course</label>
                <SearchableSelect
                  name="course"
                  options={metadata.course}
                  placeholder="Select Course"
                  defaultValue={filters.course}
                  isAdmin={isAdmin}
                  fieldType="course"
                  onChange={(val) => setFilters({ ...filters, course: val })}
                  onAdd={(val) => handleAddMetadata('course', val)}
                  onEdit={handleEditMetadata}
                  onDelete={handleDeleteMetadata}
                />
              </div>

              <div className="filter-group">
                <label>Examination</label>
                <SearchableSelect
                  name="examination"
                  options={metadata.examination}
                  placeholder="Select Examination"
                  defaultValue={filters.examination}
                  isAdmin={isAdmin}
                  fieldType="examination"
                  onChange={(val) => setFilters({ ...filters, examination: val })}
                  onAdd={(val) => handleAddMetadata('examination', val)}
                  onEdit={handleEditMetadata}
                  onDelete={handleDeleteMetadata}
                />
              </div>

              <div className="filter-group">
                <label>Paper Type</label>
                <SearchableSelect
                  name="paperType"
                  options={metadata.paperType}
                  placeholder="Select Paper Type"
                  defaultValue={filters.paperType}
                  isAdmin={isAdmin}
                  fieldType="paperType"
                  onChange={(val) => setFilters({ ...filters, paperType: val })}
                  onAdd={(val) => handleAddMetadata('paperType', val)}
                  onEdit={handleEditMetadata}
                  onDelete={handleDeleteMetadata}
                />
              </div>
            </div>

            <div className="filters-modal-footer">
              <Button variant="secondary" onClick={() => setShowFilters(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  handleSearch();
                  setShowFilters(false);
                }}
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="search-results-loading">
          <LoadingOutlined style={{ fontSize: '48px' }} spin />
        </div>
      ) : results && results.length > 0 ? (
        <div className="search-results">
          {results.map((result) => (
            <ResourceCard file={result} key={result._id} onVote={(voteData) => handleVote(result._id, voteData)} />
          ))}
        </div>
      ) : (
        <div className="search-no-results">
          <FolderOpenOutlined className="icon" />
          <QuestionCircleOutlined className="helper-icon" />
        </div>
      )}
    </main>
  );
};

export default Search;
