import React, { useState, useEffect } from 'react';
import { X, User, Mail, Phone, MapPin, Building, Lock, Navigation, CheckCircle, AlertCircle } from 'lucide-react';
import './AddVendorModal.css';

const AddVendorModal = ({ isOpen, onClose, onVendorCreated }) => {
  const [formData, setFormData] = useState({
    shopName: '',
    ownerName: '',
    email: '',
    phone: '',
    shopAddress: '',
    password: '',
    confirmPassword: '',
    latitude: '',
    longitude: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [coordinates, setCoordinates] = useState(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [map, setMap] = useState(null);
  const [marker, setMarker] = useState(null);
  const [showLocationSection, setShowLocationSection] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    if (isOpen && showLocationSection) {
      loadGoogleMaps();
    }
  }, [isOpen, showLocationSection]);

  const loadGoogleMaps = () => {
    if (window.google && window.google.maps) {
      setIsMapLoaded(true);
      setTimeout(initializeMap, 100);
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.REACT_APP_GOOGLE_MAPS_API_KEY || 'YOUR_API_KEY'}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      setIsMapLoaded(true);
      setTimeout(initializeMap, 100);
    };
    script.onerror = () => {
      setMapFailed(true);
    };
    document.head.appendChild(script);
  };

  const initializeMap = () => {
    if (!window.google || !window.google.maps) return;

    const mapElement = document.getElementById('vendor-map');
    if (!mapElement) return;

    const defaultCenter = { lat: 28.6139, lng: 77.2090 }; // Delhi coordinates
    const mapInstance = new window.google.maps.Map(mapElement, {
      zoom: 15,
      center: defaultCenter,
      mapTypeControl: true,
      streetViewControl: true,
      fullscreenControl: true
    });

    setMap(mapInstance);

    // Add click listener to map
    mapInstance.addListener('click', (event) => {
      const clickedCoordinates = {
        lat: event.latLng.lat(),
        lng: event.latLng.lng()
      };
      setCoordinates(clickedCoordinates);
      updateMarker(clickedCoordinates, mapInstance);
      
      // Update form data with coordinates
      setFormData(prev => ({
        ...prev,
        latitude: clickedCoordinates.lat.toString(),
        longitude: clickedCoordinates.lng.toString()
      }));
      
      // Reverse geocode the clicked location
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: clickedCoordinates }, (results, status) => {
        if (status === 'OK' && results[0]) {
          setFormData(prev => ({
            ...prev,
            shopAddress: results[0].formatted_address
          }));
        }
      });
    });
  };

  const updateMarker = (coords, mapInstance) => {
    if (marker) {
      marker.setMap(null);
    }

    const newMarker = new window.google.maps.Marker({
      position: coords,
      map: mapInstance,
      title: 'Shop Location',
      draggable: true
    });

    newMarker.addListener('dragend', (event) => {
      const newCoords = {
        lat: event.latLng.lat(),
        lng: event.latLng.lng()
      };
      setCoordinates(newCoords);
      
      // Update form data with new coordinates
      setFormData(prev => ({
        ...prev,
        latitude: newCoords.lat.toString(),
        longitude: newCoords.lng.toString()
      }));
      
      // Reverse geocode the new position
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: newCoords }, (results, status) => {
        if (status === 'OK' && results[0]) {
          setFormData(prev => ({
            ...prev,
            shopAddress: results[0].formatted_address
          }));
        }
      });
    });

    setMarker(newMarker);
    mapInstance.panTo(coords);
  };

  const handleGeocode = () => {
    if (!window.google || !window.google.maps || !formData.shopAddress) return;

    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ address: formData.shopAddress }, (results, status) => {
      if (status === 'OK' && results[0]) {
        const location = results[0].geometry.location;
        const coords = {
          lat: location.lat(),
          lng: location.lng()
        };
        setCoordinates(coords);
        setFormData(prev => ({
          ...prev,
          latitude: coords.lat.toString(),
          longitude: coords.lng.toString()
        }));
        if (map) {
          updateMarker(coords, map);
        }
      }
    });
  };

  const handleUseCurrentLocation = () => {
    // Clear previous location error
    if (errors.location) {
      setErrors(prev => ({ ...prev, location: '' }));
    }

    // Geolocation requires HTTPS (or localhost)
    const isHttps = window.location.protocol === 'https:';
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!(isHttps || isLocal)) {
      setErrors(prev => ({ ...prev, location: 'Location requires HTTPS or localhost. Please use a secure origin.' }));
      return;
    }

    if (!navigator.geolocation) {
      setErrors(prev => ({ ...prev, location: 'Geolocation is not supported by this browser.' }));
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setCoordinates(coords);
        setFormData(prev => ({
          ...prev,
          latitude: coords.lat.toString(),
          longitude: coords.lng.toString()
        }));
        if (map) {
          updateMarker(coords, map);
        }

        // Reverse geocode the current location
        if (window.google && window.google.maps) {
          const geocoder = new window.google.maps.Geocoder();
          geocoder.geocode({ location: coords }, (results, status) => {
            if (status === 'OK' && results[0]) {
              setFormData(prev => ({
                ...prev,
                shopAddress: results[0].formatted_address
              }));
            }
          });
        }
        setIsLocating(false);
      },
      (error) => {
        let message = 'Unable to retrieve your location.';
        if (error && typeof error.code !== 'undefined') {
          if (error.code === 1) message = 'Permission denied. Please allow location access.';
          else if (error.code === 2) message = 'Position unavailable. Try again in an open area.';
          else if (error.code === 3) message = 'Location request timed out. Please try again.';
        }
        setErrors(prev => ({ ...prev, location: message }));
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleCoordinateChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // If both lat and lng are provided, update the map
    const lat = field === 'latitude' ? parseFloat(value) : parseFloat(formData.latitude);
    const lng = field === 'longitude' ? parseFloat(value) : parseFloat(formData.longitude);
    
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      const coords = { lat, lng };
      setCoordinates(coords);
      if (map) {
        updateMarker(coords, map);
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    // Real-time validation similar to registration form
    if (name === 'email' && value.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        setErrors(prev => ({
          ...prev,
          email: 'Please enter a valid email address'
        }));
      } else {
        setErrors(prev => ({ ...prev, email: '' }));
      }
    }

    if (name === 'phone' && value.trim()) {
      const digitsOnly = value.replace(/[^0-9]/g, '');
      if (digitsOnly.length < 10 || digitsOnly.length > 15) {
        setErrors(prev => ({
          ...prev,
          phone: 'Phone number must have 10-15 digits'
        }));
      } else {
        setErrors(prev => ({ ...prev, phone: '' }));
      }
    }

    if ((name === 'password' || name === 'confirmPassword')) {
      const nextPassword = name === 'password' ? value : formData.password;
      const nextConfirm = name === 'confirmPassword' ? value : formData.confirmPassword;
      if (nextConfirm && nextPassword !== nextConfirm) {
        setErrors(prev => ({
          ...prev,
          confirmPassword: 'Passwords do not match'
        }));
      } else if (errors.confirmPassword) {
        setErrors(prev => ({ ...prev, confirmPassword: '' }));
      }
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.shopName.trim()) {
      newErrors.shopName = 'Shop name is required';
    }

    if (!formData.ownerName.trim()) {
      newErrors.ownerName = 'Owner name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else {
      const phoneDigits = formData.phone.replace(/\D/g, '');
      if (phoneDigits.length < 10 || phoneDigits.length > 15) {
        newErrors.phone = 'Phone number must have 10-15 digits';
      }
    }

    if (!formData.shopAddress.trim()) {
      newErrors.shopAddress = 'Shop address is required';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const payload = {
        shopName: formData.shopName,
        ownerName: formData.ownerName,
        email: formData.email,
        phone: formData.phone,
        shopAddress: formData.shopAddress,
        password: formData.password,
        autoGeneratePassword: false, // Always false since we're providing a password
        latitude: coordinates ? coordinates.lat : undefined,
        longitude: coordinates ? coordinates.lng : undefined
      };
      
      const response = await fetch('/api/admin/vendors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': (window.localStorage.getItem('ADMIN_API_KEY') || 'dev-admin-key')
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        // Reset form
        setFormData({
          shopName: '',
          ownerName: '',
          email: '',
          phone: '',
          shopAddress: '',
          password: '',
          confirmPassword: '',
          latitude: '',
          longitude: ''
        });
        setErrors({});
        setCoordinates(null);
        onVendorCreated(data);
        onClose();
      } else {
        console.error('Vendor creation failed:', data);
        setErrors({ submit: data.error || 'Failed to create vendor' });
      }
    } catch (error) {
      console.error('Error creating vendor:', error);
      setErrors({ submit: 'Network error. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setFormData({
        shopName: '',
        ownerName: '',
        email: '',
        phone: '',
        shopAddress: '',
        password: '',
        confirmPassword: '',
        latitude: '',
        longitude: ''
      });
      setCoordinates(null);
      setErrors({});
      setShowLocationSection(false);
      setMap(null);
      setMarker(null);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add New Vendor</h2>
          <button className="modal-close" onClick={handleClose} disabled={isLoading}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="shopName">
                <Building size={16} />
                Shop Name *
              </label>
              <input
                type="text"
                id="shopName"
                name="shopName"
                value={formData.shopName}
                onChange={handleInputChange}
                className={errors.shopName ? 'error' : ''}
                placeholder="Enter your shop name"
                disabled={isLoading}
              />
              {errors.shopName && <span className="error-text">{errors.shopName}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="ownerName">
                <User size={16} />
                Owner Name *
              </label>
              <input
                type="text"
                id="ownerName"
                name="ownerName"
                value={formData.ownerName}
                onChange={handleInputChange}
                className={errors.ownerName ? 'error' : ''}
                placeholder="Enter your full name"
                disabled={isLoading}
              />
              {errors.ownerName && <span className="error-text">{errors.ownerName}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="email">
                <Mail size={16} />
                Email Address *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={errors.email ? 'error' : ''}
                placeholder="Enter your email"
                disabled={isLoading}
              />
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="phone">
                <Phone size={16} />
                Phone Number *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className={errors.phone ? 'error' : ''}
                placeholder="Enter your phone number"
                disabled={isLoading}
              />
              {errors.phone && <span className="error-text">{errors.phone}</span>}
            </div>

            {/* Password Fields (moved up for visibility) */}
            <div className="form-group">
              <label htmlFor="password">
                <Lock size={16} />
                Password *
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className={errors.password ? 'error' : ''}
                placeholder="Create a strong password"
                disabled={isLoading}
              />
              {errors.password && <span className="error-text">{errors.password}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">
                <Lock size={16} />
                Confirm Password *
              </label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className={errors.confirmPassword ? 'error' : ''}
                placeholder="Re-enter your password"
                disabled={isLoading}
              />
              {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
            </div>

            <div className="form-group full-width">
              <label htmlFor="shopAddress">
                <MapPin size={16} />
                Shop Address *
              </label>
              <textarea
                id="shopAddress"
                name="shopAddress"
                value={formData.shopAddress}
                onChange={handleInputChange}
                className={errors.shopAddress ? 'error' : ''}
                placeholder="Enter your shop address"
                rows="3"
                disabled={isLoading}
              />
              {errors.shopAddress && <span className="error-text">{errors.shopAddress}</span>}
            </div>

            {/* Latitude/Longitude Optional Inputs (visible like registration form) */}
            <div className="form-group">
              <label htmlFor="latitude">
                <MapPin size={16} />
                Latitude (optional)
              </label>
              <input
                type="number"
                id="latitude"
                name="latitude"
                value={formData.latitude}
                onChange={(e) => handleCoordinateChange('latitude', e.target.value)}
                className={errors.latitude ? 'error' : ''}
                      placeholder="e.g. 28.6139"
                step="any"
                min="-90"
                max="90"
                disabled={isLoading}
              />
              {errors.latitude && <span className="error-text">{errors.latitude}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="longitude">
                <MapPin size={16} />
                Longitude (optional)
              </label>
              <input
                type="number"
                id="longitude"
                name="longitude"
                value={formData.longitude}
                onChange={(e) => handleCoordinateChange('longitude', e.target.value)}
                className={errors.longitude ? 'error' : ''}
                      placeholder="e.g. 77.2090"
                step="any"
                min="-180"
                max="180"
                disabled={isLoading}
              />
              {errors.longitude && <span className="error-text">{errors.longitude}</span>}
            </div>

            {/* Quick action: Use current location to auto-fill lat/lng */}
            <div className="form-group full-width">
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleUseCurrentLocation}
                disabled={isLoading || isLocating}
                style={{ width: '100%' }}
              >
                {isLocating ? 'Locating…' : 'Use Current Location'}
              </button>
            </div>


            
          </div>

          {/* Location Section */}
          <div className="location-section">
            <div className="location-header">
              <h3>Location Setup (Optional)</h3>
              <p>Pin the exact location of the shop on the map</p>
            </div>
            
            <div className="location-controls">
              {/* Quick action shown here and also usable without opening map */}
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleUseCurrentLocation}
                disabled={isLoading || isLocating}
              >
                <Navigation size={16} />
                {isLocating ? 'Locating…' : 'Use Current Location'}
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowLocationSection(!showLocationSection)}
                disabled={isLoading}
              >
                <MapPin size={16} />
                {showLocationSection ? 'Hide Map' : 'Set Location on Map'}
              </button>
              
              {formData.shopAddress && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleGeocode}
                  disabled={isLoading || !isMapLoaded}
                >
                  <Navigation size={16} />
                  Find on Map
                </button>
              )}
            </div>

            {showLocationSection && (
              <div className="map-container">
                {!isMapLoaded && !mapFailed && (
                  <div className="map-loading">
                    <div className="loading-spinner"></div>
                    <p>Loading map...</p>
                  </div>
                )}
                
                {mapFailed && (
                  <div className="map-error">
                    <AlertCircle size={24} />
                    <p>Failed to load map. Location pinning unavailable.</p>
                  </div>
                )}
                
                <div 
                  id="vendor-map" 
                  className="vendor-map"
                  style={{ 
                    height: isMapLoaded && !mapFailed ? '300px' : '0px',
                    display: isMapLoaded && !mapFailed ? 'block' : 'none'
                  }}
                ></div>
                
                {coordinates && (
                  <div className="location-info">
                    <CheckCircle size={16} />
                    <span>Location pinned: {coordinates.lat.toFixed(6)}, {coordinates.lng.toFixed(6)}</span>
                  </div>
                )}
                
                {/* manual coordinate inputs moved above with the main form */}
              </div>
            )}
            
            {errors.location && (
              <div className="error-message">
                {errors.location}
              </div>
            )}
          </div>

          {errors.submit && (
            <div className="error-message">
              {errors.submit}
            </div>
          )}


          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading}
            >
              {isLoading ? 'Creating Account...' : 'Create Vendor Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddVendorModal;
