
import React, { useEffect, useState } from "react";

import {
  Percent,
  Check,
  X,
  IndianRupee,
  Link2,
} from "lucide-react";

import "./AffiliateMarketing.css";

const DEFAULT_PLATFORMS = [
  "ZayloPe",
  "Amazon",
  "Flipkart",
  "Meesho",
  "Myntra",
  "Ajio",
];

const ADD_PLATFORM_VALUE = "__add_new_platform__";

function AffiliateMarketing({ onChange, initialData = {} }) {
  const [enabled, setEnabled] = useState(
    initialData.affiliate_enabled ?? false
  );

  const [affiliatePlatform, setAffiliatePlatform] = useState(
    initialData.affiliate_platform || "ZayloPe"
  );

  const [commissionType, setCommissionType] = useState(
    initialData.commission_type || "Percentage"
  );

  const [commissionValue, setCommissionValue] = useState(
    initialData.commission_value ?? ""
  );

  const [customPlatforms, setCustomPlatforms] = useState(
    initialData.custom_platforms || []
  );

  const [showAddPlatform, setShowAddPlatform] = useState(false);
  const [newPlatform, setNewPlatform] = useState("");

  const platforms = [
    ...new Set([
      ...DEFAULT_PLATFORMS,
      ...customPlatforms,
      ...(affiliatePlatform ? [affiliatePlatform] : []),
    ]),
  ];

  // Send affiliate details to parent component
  useEffect(() => {
    if (!onChange) return;

    onChange({
      affiliate_enabled: enabled,
      affiliate_platform: affiliatePlatform,
      commission_type: commissionType,
      commission_value: commissionValue,
      custom_platforms: customPlatforms,
    });
  }, [
    enabled,
    affiliatePlatform,
    commissionType,
    commissionValue,
    customPlatforms,
    onChange,
  ]);

  const handlePlatformChange = (value) => {
    if (value === ADD_PLATFORM_VALUE) {
      setShowAddPlatform(true);
      setNewPlatform("");
      return;
    }

    setAffiliatePlatform(value);
    setShowAddPlatform(false);
  };

  const addPlatform = () => {
    const name = newPlatform.trim();

    if (!name) return;

    const existing = platforms.find(
      (item) => item.toLowerCase() === name.toLowerCase()
    );

    if (existing) {
      setAffiliatePlatform(existing);
    } else {
      setCustomPlatforms((previous) => [...previous, name]);
      setAffiliatePlatform(name);
    }

    setNewPlatform("");
    setShowAddPlatform(false);
  };

  const cancelAddPlatform = () => {
    setNewPlatform("");
    setShowAddPlatform(false);
  };

  const handleCommissionValue = (value) => {
    if (value === "") {
      setCommissionValue("");
      return;
    }

    const number = Number(value);

    if (!Number.isFinite(number) || number < 0) return;

    if (commissionType === "Percentage" && number > 100) return;

    setCommissionValue(value);
  };

  const handleCommissionType = (value) => {
    setCommissionType(value);

    if (
      value === "Percentage" &&
      Number(commissionValue) > 100
    ) {
      setCommissionValue("");
    }
  };

  return (
    <section className="affiliate-section">
      {/* SECTION HEADING */}
      <div className="affiliate-section-heading">
        <div className="affiliate-heading-icon">
          <Percent size={21} />
        </div>

        <div>
          <h3>Affiliate Marketing</h3>
          <p>
            Configure affiliate platforms and commission details.
          </p>
        </div>
      </div>

      {/* ENABLE AFFILIATE MARKETING */}
      <div className="affiliate-enable-row">
        <div className="affiliate-enable-info">
          <strong>Enable Affiliate Marketing</strong>
          <p>
            Allow this product to be promoted through affiliate marketing.
          </p>
        </div>

        <div className="affiliate-toggle-group">
          <button
            type="button"
            className={!enabled ? "selected" : ""}
            onClick={() => setEnabled(false)}
          >
            No
          </button>

          <button
            type="button"
            className={enabled ? "selected" : ""}
            onClick={() => setEnabled(true)}
          >
            Yes
          </button>
        </div>
      </div>

      {/* AFFILIATE DETAILS */}
      {enabled && (
        <div className="affiliate-fields">
          <div className="affiliate-fields-heading">
            <div className="affiliate-fields-icon">
              <Link2 size={18} />
            </div>

            <div>
              <h4>Affiliate Configuration</h4>
              <p>
                Select your affiliate platform and commission structure.
              </p>
            </div>
          </div>

          <div className="affiliate-commission-grid">
            {/* AFFILIATE PLATFORM */}
            <div className="affiliate-field">
              <label>
                Affiliate Platform <span>*</span>
              </label>

              <select
                value={affiliatePlatform}
                onChange={(event) =>
                  handlePlatformChange(event.target.value)
                }
              >
                {platforms.map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}

                <option value={ADD_PLATFORM_VALUE}>
                  + Add New Platform
                </option>
              </select>

              <small>
                Select the platform associated with this product.
              </small>

              {showAddPlatform && (
                <div className="affiliate-add-platform">
                  <input
                    type="text"
                    value={newPlatform}
                    onChange={(event) =>
                      setNewPlatform(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addPlatform();
                      }

                      if (event.key === "Escape") {
                        cancelAddPlatform();
                      }
                    }}
                    placeholder="Enter platform name"
                    autoFocus
                  />

                  <div className="affiliate-platform-actions">
                    <button
                      type="button"
                      className="affiliate-add-btn"
                      onClick={addPlatform}
                      disabled={!newPlatform.trim()}
                    >
                      <Check size={16} />
                      Add
                    </button>

                    <button
                      type="button"
                      className="affiliate-cancel-btn"
                      onClick={cancelAddPlatform}
                    >
                      <X size={16} />
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* COMMISSION TYPE */}
            <div className="affiliate-field">
              <label>
                Commission Type <span>*</span>
              </label>

              <select
                value={commissionType}
                onChange={(event) =>
                  handleCommissionType(event.target.value)
                }
              >
                <option value="Percentage">
                  Percentage (%)
                </option>

                <option value="Fixed">
                  Fixed Amount (₹)
                </option>
              </select>

              <small>
                Choose how the affiliate commission is calculated.
              </small>
            </div>

            {/* COMMISSION VALUE */}
            <div className="affiliate-field affiliate-commission-value">
              <label>
                {commissionType === "Percentage" ? (
                  <Percent size={15} />
                ) : (
                  <IndianRupee size={15} />
                )}

                Commission Value <span>*</span>
              </label>

              <div className="affiliate-input-wrapper">
                <input
                  type="number"
                  min="0.01"
                  max={
                    commissionType === "Percentage"
                      ? "100"
                      : undefined
                  }
                  step="0.01"
                  value={commissionValue}
                  onChange={(event) =>
                    handleCommissionValue(event.target.value)
                  }
                  placeholder={
                    commissionType === "Percentage"
                      ? "Example: 10"
                      : "Example: 150"
                  }
                />

                <span className="affiliate-input-suffix">
                  {commissionType === "Percentage" ? "%" : "₹"}
                </span>
              </div>

              <small>
                {commissionType === "Percentage"
                  ? "Enter commission percentage (0–100%)."
                  : "Enter fixed commission amount in rupees."}
              </small>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default AffiliateMarketing;
