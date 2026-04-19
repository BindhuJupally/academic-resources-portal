import React, { useState, useRef, useEffect } from 'react';
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import './SearchableSelect.css';

const SearchableSelect = ({
  name,
  options = [],
  placeholder,
  defaultValue = '',
  isAdmin = false,
  fieldType,
  onAdd,
  onEdit,
  onDelete,
  onChange
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOption, setSelectedOption] = useState(defaultValue);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const containerRef = useRef(null);

  const filteredOptions = options.filter(option =>
    option.value.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
        setEditingId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (option) => {
    if (editingId) return;
    setSelectedOption(option.value);
    setIsOpen(false);
    setSearchTerm('');
    if (onChange) {
      onChange(option.value);
    }
  };

  const handleInputClick = () => {
    setIsOpen(!isOpen);
  };

  const handleAdd = (e) => {
    e.stopPropagation();
    if (searchTerm && onAdd) {
      onAdd(searchTerm);
      setSearchTerm('');
    }
  };

  const startEdit = (e, option) => {
    e.stopPropagation();
    setEditingId(option.id);
    setEditValue(option.value);
  };

  const cancelEdit = (e) => {
    e.stopPropagation();
    setEditingId(null);
    setEditValue('');
  };

  const saveEdit = (e) => {
    e.stopPropagation();
    if (editValue && onEdit) {
      if (fieldType) {
        onEdit(fieldType, editingId, editValue);
      } else {
        onEdit(editingId, editValue);
      }
      setEditingId(null);
      setEditValue('');
    }
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    if (onDelete) {
      if (fieldType) {
        onDelete(fieldType, id);
      } else {
        onDelete(id);
      }
    }
  };

  return (
    <div className="searchable-select-container" ref={containerRef}>
      <input type="hidden" name={name} value={selectedOption} />
      <div 
        className={`searchable-select-input ${isOpen ? 'active' : ''}`} 
        onClick={handleInputClick}
      >
        {isOpen ? (
          <div className="search-input-wrapper">
            <input
              type="text"
              className="search-input"
              placeholder="Type to filter..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
            {isAdmin && searchTerm && (
              <button type="button" className="add-btn" onClick={handleAdd} title="Add new">
                <PlusOutlined />
              </button>
            )}
          </div>
        ) : (
          <span className={`selected-text ${!selectedOption ? 'placeholder' : ''}`}>
            {selectedOption || placeholder}
          </span>
        )}
        <div className="arrow-icon"></div>
      </div>

      {isOpen && (
        <ul className="options-list">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option) => (
              <li 
                key={option.id} 
                className={`option-item ${selectedOption === option.value ? 'selected' : ''} ${editingId === option.id ? 'editing' : ''}`}
                onClick={() => handleSelect(option)}
              >
                {editingId === option.id ? (
                  <div className="edit-wrapper" onClick={(e) => e.stopPropagation()}>
                    <input 
                      type="text" 
                      value={editValue} 
                      onChange={(e) => setEditValue(e.target.value)}
                      autoFocus
                    />
                    <div className="edit-actions">
                      <CheckOutlined className="save-icon" onClick={saveEdit} />
                      <CloseOutlined className="cancel-icon" onClick={cancelEdit} />
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="option-text">{option.value}</span>
                    {isAdmin && (
                      <div className="admin-actions">
                        <EditOutlined className="edit-icon" onClick={(e) => startEdit(e, option)} />
                        <DeleteOutlined className="delete-icon" onClick={(e) => handleDelete(e, option.id)} />
                      </div>
                    )}
                  </>
                )}
              </li>
            ))
          ) : (
            <li className="no-options">No matches found</li>
          )}
        </ul>
      )}
    </div>
  );
};

export default SearchableSelect;
