
import React, { useEffect, useState } from "react";

import {
  Link,
  Percent,
  Check,
  X,
  IndianRupee,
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

  const [productUrl, setProductUrl] = useState(
    initialData.product_url || ""
  );

  // Affiliate platform separate field
  const [affiliatePlatform, setAffiliatePlatform] = useState(
    initialData.affiliate_platform || "ZayloPe"
  );

  // Commission type: Percentage or Fixed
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

  // Send updated data to parent product form
  useEffect(() => {
    if (!onChange) return;

    onChange({
      affiliate_enabled: enabled,
      product_url: productUrl,
      affiliate_platform: affiliatePlatform,
      commission_type: commissionType,
      commission_value: commissionValue,
      custom_platforms: customPlatforms,
    });
  }, [
    enabled,
    productUrl,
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

    // Percentage commission cannot exceed 100
    if (commissionType === "Percentage" && number > 100) return;

    setCommissionValue(value);
  };

  const handleCommissionType = (value) => {
    setCommissionType(value);

    // Clear an invalid percentage when switching commission type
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
            Configure affiliate links, platforms and commission details.
          </p>
        </div>
      </div>

      {/* ENABLE AFFILIATE MARKETING */}

      <div className="affiliate-enable-row">
        <div>
          <strong>Enable Affiliate Marketing</strong>

          <p>
            Allow this product to be promoted through affiliate links.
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

          {/* PRODUCT URL */}

          <div className="affiliate-field">
            <label>
              <Link size={15} />
              Affiliate Product URL *
            </label>

            <input
              type="url"
              value={productUrl}
              onChange={(event) =>
                setProductUrl(event.target.value)
              }
              placeholder="https://example.com/product"
              required
            />

            <small>
              Enter the external product or affiliate URL.
            </small>
          </div>

          <div className="affiliate-commission-grid">

            {/* AFFILIATE PLATFORM */}

            <div className="affiliate-field">
              <label>Affiliate Platform *</label>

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
                      onClick={addPlatform}
                      disabled={!newPlatform.trim()}
                    >
                      <Check size={16} />
                      Add
                    </button>

                    <button
                      type="button"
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
              <label>Commission Type *</label>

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

            <div className="affiliate-field">
              <label>
                {commissionType === "Percentage" ? (
                  <Percent size={15} />
                ) : (
                  <IndianRupee size={15} />
                )}

                Commission Value *
              </label>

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
                required
              />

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
