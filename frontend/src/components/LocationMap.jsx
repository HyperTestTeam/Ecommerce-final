
import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";

import {
  X,
  Search,
  MapPin,
  LocateFixed,
  Loader2,
  Check,
} from "lucide-react";

import "leaflet/dist/leaflet.css";
import "./LocationMap.css";

const DEFAULT_LOCATION = {
  latitude: 16.5062,
  longitude: 80.6480,
  address: "Vijayawada, Andhra Pradesh, India",
  city: "Vijayawada",
  state: "Andhra Pradesh",
  pincode: "",
  country: "India",
};

// Custom Leaflet marker icon
const locationIcon = L.icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const reverseGeocode = async (latitude, longitude) => {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`
  );

  if (!response.ok) {
    throw new Error("Unable to find this address.");
  }

  const data = await response.json();
  const address = data.address || {};

  return {
    latitude: Number(latitude.toFixed(6)),
    longitude: Number(longitude.toFixed(6)),
    address: data.display_name || "",
    city:
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.county ||
      "",
    state: address.state || address.region || "",
    pincode: address.postcode
      ? address.postcode.replace(/\D/g, "").slice(0, 6)
      : "",
    country: address.country || "",
  };
};

function MapUpdater({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.flyTo(position, 15, {
        duration: 1,
      });
    }
  }, [position, map]);

  return null;
}

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function LocationMap({
  initialLocation,
  onConfirm,
  onClose,
}) {
  const [position, setPosition] = useState([
    initialLocation?.latitude ?? DEFAULT_LOCATION.latitude,
    initialLocation?.longitude ?? DEFAULT_LOCATION.longitude,
  ]);

  const [selectedLocation, setSelectedLocation] = useState(
    initialLocation || DEFAULT_LOCATION
  );

  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const selectCoordinates = async (latitude, longitude) => {
    setPosition([latitude, longitude]);
    setLoading(true);
    setError("");

    try {
      const location = await reverseGeocode(latitude, longitude);
      setSelectedLocation(location);
    } catch (err) {
      setError(err.message || "Unable to get location details.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();

    if (!searchText.trim()) {
      setError("Please enter a location.");
      return;
    }

    setSearching(true);
    setError("");
    setSearchResults([]);

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(
          searchText
        )}`
      );

      if (!response.ok) {
        throw new Error("Location search failed.");
      }

      const results = await response.json();

      if (!results.length) {
        setError("No locations found. Try another search.");
        return;
      }

      setSearchResults(results);
    } catch (err) {
      setError(err.message || "Unable to search location.");
    } finally {
      setSearching(false);
    }
  };

  const handleResultSelect = async (result) => {
    setSearchResults([]);

    await selectCoordinates(
      Number(result.lat),
      Number(result.lon)
    );
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Your browser does not support location detection.");
      return;
    }

    setLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (location) => {
        await selectCoordinates(
          location.coords.latitude,
          location.coords.longitude
        );
      },
      (err) => {
        setLoading(false);

        if (err.code === 1) {
          setError("Please allow location permission in your browser.");
        } else {
          setError("Unable to detect your current location.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const handleConfirm = () => {
    if (!selectedLocation?.city || !selectedLocation?.state) {
      setError("Please select a valid location with city and state.");
      return;
    }

    if (!/^\d{6}$/.test(selectedLocation.pincode || "")) {
      setError(
        "Selected location does not have a valid 6-digit pincode. Please select another location."
      );
      return;
    }

    onConfirm({
      ...selectedLocation,
      latitude: Number(selectedLocation.latitude.toFixed(6)),
      longitude: Number(selectedLocation.longitude.toFixed(6)),
    });
  };

  return (
    <div className="location-map-overlay">
      <div className="location-map-modal">

        <div className="location-map-header">
          <div>
            <h2>Select Your Location</h2>
            <p>Choose your delivery location on the map</p>
          </div>

          <button
            type="button"
            className="location-map-close"
            onClick={onClose}
            aria-label="Close map"
          >
            <X size={21} />
          </button>
        </div>

        <form
          className="location-map-search"
          onSubmit={handleSearch}
        >
          <Search size={19} />

          <input
            type="text"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search city, area, street or pincode..."
          />

          <button type="submit" disabled={searching}>
            {searching ? (
              <Loader2 className="location-spinner" size={18} />
            ) : (
              "Search"
            )}
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="location-search-results">
            {searchResults.map((result) => (
              <button
                type="button"
                key={result.place_id}
                onClick={() => handleResultSelect(result)}
              >
                <MapPin size={17} />
                <span>{result.display_name}</span>
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          className="location-current-button"
          onClick={handleCurrentLocation}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="location-spinner" size={18} />
          ) : (
            <LocateFixed size={18} />
          )}
          Use my current location
        </button>

        <div className="location-map-view">
          <MapContainer
            center={position}
            zoom={13}
            scrollWheelZoom={true}
            className="location-leaflet-map"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapUpdater position={position} />

            <MapClickHandler
              onSelect={selectCoordinates}
            />

            <Marker
              position={position}
              icon={locationIcon}
              draggable={true}
              eventHandlers={{
                dragend: (event) => {
                  const marker = event.target;
                  const coordinates = marker.getLatLng();

                  selectCoordinates(
                    coordinates.lat,
                    coordinates.lng
                  );
                },
              }}
            />
          </MapContainer>
        </div>

        <div className="location-selected-address">
          <div className="location-address-icon">
            <MapPin size={21} />
          </div>

          <div className="location-address-details">
            <h4>Selected Location</h4>

            {loading ? (
              <p>Getting address details...</p>
            ) : (
              <p>
                {selectedLocation?.address ||
                  "Click on the map to select a location"}
              </p>
            )}

            {selectedLocation?.city && (
              <span>
                {selectedLocation.city},{" "}
                {selectedLocation.state}
                {selectedLocation.pincode
                  ? ` - ${selectedLocation.pincode}`
                  : ""}
              </span>
            )}
          </div>
        </div>

        {error && (
          <div className="location-map-error">
            {error}
          </div>
        )}

        <div className="location-map-footer">
          <button
            type="button"
            className="location-cancel-button"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="button"
            className="location-confirm-button"
            onClick={handleConfirm}
            disabled={loading}
          >
            <Check size={18} />
            Confirm Location
          </button>
        </div>

      </div>
    </div>
  );
}

export default LocationMap;
