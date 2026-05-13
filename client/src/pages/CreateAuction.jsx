import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/Spinner';

const CreateAuction = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [error, setError] = useState('');
  
  // Set default start time to now + 1 hour
  const getMinEndTime = () => {
    const d = new Date();
    d.setHours(d.getHours() + 1);
    // Format to yyyy-MM-ddThh:mm
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startPrice: '',
    imageUrl: '',
    endTime: getMinEndTime()
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      return setError('Image must be under 5 MB');
    }

    const uploadData = new FormData();
    uploadData.append('image', file);

    setIsUploadingImage(true);
    setError('');

    try {
      const { data } = await api.post('/upload/image', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFormData((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      addToast('Image uploaded successfully', 'success');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload image');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.title.length > 120) {
      return setError('Title must be 120 characters or less.');
    }
    if (formData.description.length < 20) {
      return setError('Description must be at least 20 characters.');
    }
    
    const startPriceNum = parseFloat(formData.startPrice);
    if (isNaN(startPriceNum) || startPriceNum < 1) {
      return setError('Starting price must be at least 1.');
    }

    const endDate = new Date(formData.endTime);
    const minDate = new Date();
    minDate.setHours(minDate.getHours() + 1);
    
    if (endDate < minDate) {
      return setError('End time must be at least 1 hour in the future.');
    }

    setIsLoading(true);

    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        startPrice: startPriceNum,
        endTime: new Date(formData.endTime).toISOString(),
        ...(formData.imageUrl && { imageUrl: formData.imageUrl })
      };

      const { data } = await api.post('/auctions', payload);
      
      addToast('Lot listed successfully', 'success');
      setTimeout(() => {
        navigate(`/auction/${data._id}`);
      }, 1500);
      
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create listing.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-auction-bg flex items-center justify-center px-4 py-12">
      <div className="bg-auction-surface border-l-4 border-auction-gold border-t border-r border-b border-auction-border p-8 md:p-12 w-full max-w-2xl shadow-2xl relative">
        <div className="absolute -inset-0.5 bg-auction-gold opacity-5 blur-xl -z-10"></div>
        
        {/* Header */}
        <p className="font-mono text-2xs text-auction-gold uppercase tracking-[0.3em] mb-2">
          Present your asset
        </p>
        <h1 className="font-cormorant text-5xl text-auction-text font-light mb-1">
          New Listing
        </h1>
        <div className="w-8 h-px bg-auction-gold mb-8" />

        <form onSubmit={handleSubmit}>
          {/* Global Error */}
          {error && (
            <div className="border-l-2 border-auction-red bg-auction-red/5 px-4 py-3 mb-6">
              <p className="font-mono text-xs text-auction-red">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Title */}
            <div className="md:col-span-2">
              <label htmlFor="title" className="font-mono text-2xs text-auction-muted uppercase tracking-widest block mb-2">
                Title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                maxLength="120"
                value={formData.title}
                onChange={handleChange}
                className="input-dark w-full"
                placeholder="e.g. 19th Century French Bronze Mantel Clock"
              />
              <p className={`font-mono text-2xs text-right mt-1 ${
                formData.title.length > 100 ? "text-auction-red" : "text-auction-muted"
              }`}>
                {formData.title.length}/120
              </p>
            </div>

            {/* Start Price */}
            <div>
              <label htmlFor="startPrice" className="font-mono text-2xs text-auction-muted uppercase tracking-widest block mb-2">
                Starting Price (USD)
              </label>
              <input
                id="startPrice"
                name="startPrice"
                type="number"
                step="0.01"
                min="1"
                required
                value={formData.startPrice}
                onChange={handleChange}
                className="input-dark w-full"
                placeholder="₹ 0"
              />
            </div>

            {/* End Time */}
            <div>
              <label htmlFor="endTime" className="font-mono text-2xs text-auction-muted uppercase tracking-widest block mb-2">
                End Date & Time
              </label>
              <input
                id="endTime"
                name="endTime"
                type="datetime-local"
                required
                min={getMinEndTime()}
                value={formData.endTime}
                onChange={handleChange}
                className="input-dark w-full [&::-webkit-calendar-picker-indicator]:filter [&::-webkit-calendar-picker-indicator]:invert"
              />
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label htmlFor="description" className="font-mono text-2xs text-auction-muted uppercase tracking-widest block mb-2">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                required
                rows="5"
                minLength="20"
                value={formData.description}
                onChange={handleChange}
                className="input-dark w-full min-h-[120px] resize-y"
                placeholder="Provide a detailed description of the item, its history, condition, and provenance..."
              />
            </div>

            {/* Image Upload */}
            <div className="md:col-span-2">
              <label htmlFor="imageUrl" className="font-mono text-2xs text-auction-muted uppercase tracking-widest block mb-2">
                Item Image
              </label>
              
              <div className="relative">
                <input
                  id="imageUpload"
                  type="file"
                  accept="image/jpeg, image/png, image/webp"
                  onChange={handleImageUpload}
                  disabled={isUploadingImage}
                  className="hidden"
                />
                
                {!formData.imageUrl ? (
                  <label 
                    htmlFor="imageUpload"
                    className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-auction-border hover:border-auction-gold transition-colors cursor-pointer bg-auction-card ${isUploadingImage ? 'opacity-50 pointer-events-none' : ''}`}
                  >
                    {isUploadingImage ? (
                      <div className="flex flex-col items-center gap-3">
                        <Spinner size={24} className="text-auction-gold" />
                        <span className="font-mono text-xs text-auction-muted">Uploading...</span>
                      </div>
                    ) : (
                      <>
                        <svg className="w-8 h-8 text-auction-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="font-mono text-xs text-auction-muted uppercase tracking-widest">Click to upload image</span>
                        <span className="font-mono text-2xs text-auction-muted/50 mt-1">JPEG, PNG, WEBP up to 5MB</span>
                      </>
                    )}
                  </label>
                ) : (
                  <div className="relative group">
                    <img 
                      src={formData.imageUrl} 
                      alt="Preview"
                      className="w-full h-64 object-cover border border-auction-border"
                    />
                    <label 
                      htmlFor="imageUpload"
                      className="absolute inset-0 bg-auction-bg/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                    >
                      <span className="font-mono text-xs text-auction-text uppercase tracking-widest border border-auction-border px-4 py-2 hover:border-auction-gold transition-colors">
                        Change Image
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Submit button */}
          <div className="mt-8 pt-6 border-t border-auction-border flex justify-end space-x-4">
            <button 
              type="button" 
              onClick={() => navigate(-1)} 
              className="btn-ghost px-6 py-3"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={isLoading} 
              className="btn-gold flex-1 md:flex-none flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Spinner size={16} className="text-auction-bg" />
                  <span>Processing...</span>
                </>
              ) : (
                "List This Item"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateAuction;
