
import { useEffect, useState } from "react";
import api from "./api";
import Login from "./Login";
import "./App.css";

const initialForm = {
  device_name: "",
  device_type: "Laptop",
  serial_number: "",
  assigned_to: "",
  disk_encrypted: false,
  screen_lock: false,
  antivirus_running: false
};

function Dashboard({ user, onLogout }) {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [registering, setRegistering] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [returning, setReturning] = useState(false);

  const [editingDevice, setEditingDevice] = useState(null);
  const [returningDevice, setReturningDevice] = useState(null);
  const [returnNote, setReturnNote] = useState("");

  const [selectedHistory, setSelectedHistory] = useState(null);
  const [deviceHistory, setDeviceHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterSecurity, setFilterSecurity] = useState("All");
  const [filterReturn, setFilterReturn] = useState("All");

  const [form, setForm] = useState(initialForm);

  // Fetch all devices
  const fetchDevices = async () => {
    try {
      const response = await api.get("/devices");

      setDevices(response.data.devices || []);
      setError("");

      return true;
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load devices. Please check the backend server."
      );

      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  // Handle registration form changes
  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value
    }));

    setError("");
    setMessage("");
  };

  // Register a new device
  const handleRegister = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    const deviceName = form.device_name.trim();
    const serialNumber = form.serial_number.trim();
    const assignedTo = form.assigned_to.trim();

    if (!deviceName) {
      setError("Please enter a device name.");
      return;
    }

    if (!serialNumber) {
      setError("Please enter the device serial number.");
      return;
    }

    if (serialNumber.length > 100) {
      setError("Serial number cannot exceed 100 characters.");
      return;
    }

    const duplicateDevice = devices.find(
      (device) =>
        device.serial_number.toLowerCase() === serialNumber.toLowerCase()
    );

    if (duplicateDevice) {
      setError("This serial number is already registered.");
      return;
    }

    setRegistering(true);

    try {
      await api.post("/devices", {
        ...form,
        device_name: deviceName,
        serial_number: serialNumber,
        assigned_to: assignedTo || null
      });

      setForm({ ...initialForm });
      setMessage("Device registered successfully!");

      await fetchDevices();
    } catch (err) {
      const status = err.response?.status;
      const errorMessage = err.response?.data?.message || "";

      if (
        status === 409 ||
        errorMessage.toLowerCase().includes("serial")
      ) {
        setError(
          "This serial number is already registered. Please use a different serial number."
        );
      } else {
        setError(
          errorMessage ||
          "Device registration failed. Please try again."
        );
      }
    } finally {
      setRegistering(false);
    }
  };

  // Handle security checkbox changes
  const handleSecurityChange = (event) => {
    const { name, checked } = event.target;

    setEditingDevice((previous) => ({
      ...previous,
      [name]: checked
    }));

    setError("");
    setMessage("");
  };

  // Save updated security settings
  const handleSaveSecurity = async () => {
    if (!editingDevice) return;

    setError("");
    setMessage("");
    setSavingSecurity(true);

    try {
      await api.put(
        `/devices/${editingDevice.id}/security`,
        {
          disk_encrypted: editingDevice.disk_encrypted,
          screen_lock: editingDevice.screen_lock,
          antivirus_running: editingDevice.antivirus_running
        }
      );

      setEditingDevice(null);
      setMessage("Device security updated successfully!");

      await fetchDevices();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update device security. Please try again."
      );
    } finally {
      setSavingSecurity(false);
    }
  };

  // Handle device return
  const handleReturnDevice = async () => {
    if (!returningDevice) return;

    if (!returnNote.trim()) {
      setError("Please enter a reason for returning the device.");
      return;
    }

    setError("");
    setMessage("");
    setReturning(true);

    try {
      await api.put(
        `/devices/${returningDevice.id}/return`,
        {
          return_note: returnNote.trim()
        }
      );

      setReturningDevice(null);
      setReturnNote("");
      setMessage("Device returned successfully!");

      await fetchDevices();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to return device. Please try again."
      );
    } finally {
      setReturning(false);
    }
  };

  // Fetch device history
  const handleViewHistory = async (device) => {
    setSelectedHistory(device);
    setDeviceHistory([]);
    setHistoryLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await api.get(
        `/devices/${device.id}/history`
      );

      setDeviceHistory(response.data.history || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load device history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // Search and filter devices
  const filteredDevices = devices.filter((device) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (device.device_name || "").toLowerCase().includes(search) ||
      (device.serial_number || "").toLowerCase().includes(search) ||
      (device.assigned_to || "").toLowerCase().includes(search);

    const matchesType =
      filterType === "All" || device.device_type === filterType;

    const matchesSecurity =
      filterSecurity === "All" || device.status === filterSecurity;

    const matchesReturn =
      filterReturn === "All" ||
      (filterReturn === "Returned" && device.is_returned) ||
      (filterReturn === "Assigned" && !device.is_returned);

    return (
      matchesSearch &&
      matchesType &&
      matchesSecurity &&
      matchesReturn
    );
  });

  // Dashboard statistics
  const totalDevices = devices.length;

  const safeDevices = devices.filter(
    (device) => device.status === "Safe" && !device.is_returned
  ).length;

  const unsafeDevices = devices.filter(
    (device) => device.status === "Not Safe" && !device.is_returned
  ).length;

  const returnedDevices = devices.filter(
    (device) => device.is_returned
  ).length;

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>Device<span>Track</span></h2>

        <nav>
          <a className="active" href="#dashboard">Dashboard</a>
          <a href="#inventory">Device Inventory</a>
          <a href="#register">Register Device</a>
        </nav>

        <div className="sidebar-footer">
          Device Tracker v1.0
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* Header */}
        <header className="topbar">
          <div>
            <p className="eyebrow">DEVICE MANAGEMENT SYSTEM</p>
            <h1>Dashboard</h1>
            <p className="subtitle">
              Monitor your organization's devices and security.
            </p>
          </div>

          <div className="admin-profile">
            <span>{user?.name || "Administrator"}</span>

            <button
              onClick={onLogout}
              className="logout-button"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Messages */}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="success-message" role="status">
            {message}
          </div>
        )}

        {/* Dashboard Statistics */}
        <section className="stats-grid" id="dashboard">

          <div className="stat-card">
            <p>Total Devices</p>
            <h2>{totalDevices}</h2>
          </div>

          <div className="stat-card safe-card">
            <p>Safe Devices</p>
            <h2>{safeDevices}</h2>
          </div>

          <div className="stat-card unsafe-card">
            <p>Not Safe</p>
            <h2>{unsafeDevices}</h2>
          </div>

          <div className="stat-card returned-card">
            <p>Returned</p>
            <h2>{returnedDevices}</h2>
          </div>

        </section>

        {/* Register Device */}
        <section className="inventory-section" id="register">

          <div className="section-heading">
            <div>
              <h2>Register New Device</h2>
              <p>Enter the device details and security information.</p>
            </div>
          </div>

          <form className="device-form" onSubmit={handleRegister}>

            <div className="form-grid">

              <label>
                Device Name
                <input
                  type="text"
                  name="device_name"
                  value={form.device_name}
                  onChange={handleChange}
                  placeholder="e.g. Dell Latitude"
                  maxLength="150"
                  required
                />
              </label>

              <label>
                Device Type
                <select
                  name="device_type"
                  value={form.device_type}
                  onChange={handleChange}
                  required
                >
                  <option value="Laptop">Laptop</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Mobile">Mobile</option>
                  <option value="Tablet">Tablet</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label>
                Serial Number
                <input
                  type="text"
                  name="serial_number"
                  value={form.serial_number}
                  onChange={handleChange}
                  placeholder="Enter unique serial number"
                  maxLength="100"
                  required
                />
              </label>

              <label>
                Assigned Employee
                <input
                  type="text"
                  name="assigned_to"
                  value={form.assigned_to}
                  onChange={handleChange}
                  placeholder="Employee name"
                />
              </label>

            </div>

            <h3 className="security-heading">
              Security Configuration
            </h3>

            <div className="checkbox-grid">

              <label className="checkbox-item">
                <input
                  type="checkbox"
                  name="disk_encrypted"
                  checked={form.disk_encrypted}
                  onChange={handleChange}
                />
                Disk Encryption Enabled
              </label>

              <label className="checkbox-item">
                <input
                  type="checkbox"
                  name="screen_lock"
                  checked={form.screen_lock}
                  onChange={handleChange}
                />
                Screen Lock Enabled
              </label>

              <label className="checkbox-item">
                <input
                  type="checkbox"
                  name="antivirus_running"
                  checked={form.antivirus_running}
                  onChange={handleChange}
                />
                Antivirus Running
              </label>

            </div>

            <button type="submit" disabled={registering}>
              {registering ? "Registering..." : "Register Device"}
            </button>

          </form>
        </section>

        {/* Device Inventory */}
        <section className="inventory-section" id="inventory">

          <div className="section-heading">
            <div>
              <h2>Device Inventory</h2>
              <p>Overview of all registered devices.</p>
            </div>

            <button
              onClick={fetchDevices}
              disabled={loading}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <p>Loading devices...</p>
          ) : devices.length === 0 ? (
            <p>No devices registered yet.</p>
          ) : (
            <>

              {/* Device History Panel */}
              {selectedHistory && (
                <div className="security-edit-panel">

                  <div className="section-heading">
                    <div>
                      <h2>Device History</h2>
                      <p>
                        History for:
                        <strong> {selectedHistory.device_name}</strong>
                      </p>
                      <p>
                        Serial Number: {selectedHistory.serial_number}
                      </p>
                    </div>

                    <button
                      className="cancel-button"
                      onClick={() => {
                        setSelectedHistory(null);
                        setDeviceHistory([]);
                      }}
                    >
                      Close
                    </button>
                  </div>

                  {historyLoading ? (
                    <p>Loading device history...</p>
                  ) : deviceHistory.length === 0 ? (
                    <p>No history records found for this device.</p>
                  ) : (
                    <div className="table-wrapper">
                      <table>
                        <thead>
                          <tr>
                            <th>Date &amp; Time</th>
                            <th>Action</th>
                            <th>Field Changed</th>
                            <th>Old Value</th>
                            <th>New Value</th>
                            <th>Note</th>
                          </tr>
                        </thead>

                        <tbody>
                          {deviceHistory.map((record) => (
                            <tr key={record.id}>
                              <td>
                                {new Date(record.changed_at).toLocaleString()}
                              </td>
                              <td>{record.action}</td>
                              <td>{record.field_changed || "—"}</td>
                              <td>{record.old_value ?? "—"}</td>
                              <td>{record.new_value ?? "—"}</td>
                              <td>{record.note || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                </div>
              )}

              {/* Return Device Panel */}
              {returningDevice && (
                <div className="security-edit-panel">

                  <div className="section-heading">
                    <div>
                      <h2>Return Device</h2>
                      <p>
                        Device:
                        <strong> {returningDevice.device_name}</strong>
                      </p>
                      <p>
                        Serial Number: {returningDevice.serial_number}
                      </p>
                    </div>

                    <button
                      className="cancel-button"
                      onClick={() => {
                        setReturningDevice(null);
                        setReturnNote("");
                        setError("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>

                  <label className="return-note-label">
                    Reason for Returning Device
                    <textarea
                      value={returnNote}
                      onChange={(event) => {
                        setReturnNote(event.target.value);
                        setError("");
                      }}
                      placeholder="Enter the reason for returning this device..."
                      rows="4"
                      required
                    />
                  </label>

                  <button
                    className="return-button"
                    onClick={handleReturnDevice}
                    disabled={!returnNote.trim() || returning}
                  >
                    {returning ? "Processing Return..." : "Confirm Device Return"}
                  </button>

                </div>
              )}

              {/* Security Editing Panel */}
              {editingDevice && (
                <div className="security-edit-panel">

                  <div className="section-heading">
                    <div>
                      <h2>Edit Device Security</h2>
                      <p>
                        Updating security for:
                        <strong> {editingDevice.device_name}</strong>
                      </p>
                    </div>

                    <button
                      className="cancel-button"
                      onClick={() => {
                        setEditingDevice(null);
                        setError("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="security-edit-options">

                    <label>
                      <input
                        type="checkbox"
                        name="disk_encrypted"
                        checked={editingDevice.disk_encrypted}
                        onChange={handleSecurityChange}
                      />
                      Disk Encryption
                    </label>

                    <label>
                      <input
                        type="checkbox"
                        name="screen_lock"
                        checked={editingDevice.screen_lock}
                        onChange={handleSecurityChange}
                      />
                      Screen Lock
                    </label>

                    <label>
                      <input
                        type="checkbox"
                        name="antivirus_running"
                        checked={editingDevice.antivirus_running}
                        onChange={handleSecurityChange}
                      />
                      Antivirus Running
                    </label>

                  </div>

                  <button
                    className="save-button"
                    onClick={handleSaveSecurity}
                    disabled={savingSecurity}
                  >
                    {savingSecurity ? "Saving..." : "Save Security Changes"}
                  </button>

                </div>
              )}

              {/* Search and Filter Section */}
              <div className="search-filter-section">

                <h3>Search and Filter Devices</h3>

                <div className="form-grid">

                  <label>
                    Search Devices
                    <input
                      type="text"
                      placeholder="Search name, serial number or employee..."
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                    />
                  </label>

                  <label>
                    Device Type
                    <select
                      value={filterType}
                      onChange={(event) => setFilterType(event.target.value)}
                    >
                      <option value="All">All Types</option>
                      <option value="Laptop">Laptop</option>
                      <option value="Desktop">Desktop</option>
                      <option value="Mobile">Mobile</option>
                      <option value="Tablet">Tablet</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>

                  <label>
                    Security Status
                    <select
                      value={filterSecurity}
                      onChange={(event) => setFilterSecurity(event.target.value)}
                    >
                      <option value="All">All Statuses</option>
                      <option value="Safe">Safe</option>
                      <option value="Not Safe">Not Safe</option>
                    </select>
                  </label>

                  <label>
                    Return Status
                    <select
                      value={filterReturn}
                      onChange={(event) => setFilterReturn(event.target.value)}
                    >
                      <option value="All">All Devices</option>
                      <option value="Assigned">Assigned</option>
                      <option value="Returned">Returned</option>
                    </select>
                  </label>

                </div>

                <p>
                  Showing {filteredDevices.length} of {devices.length} devices.
                </p>

                <button
                  className="cancel-button"
                  onClick={() => {
                    setSearchTerm("");
                    setFilterType("All");
                    setFilterSecurity("All");
                    setFilterReturn("All");
                  }}
                >
                  Clear Filters
                </button>

              </div>

              {/* Inventory Table */}
              <div className="table-wrapper">

                <table>
                  <thead>
                    <tr>
                      <th>Device</th>
                      <th>Type</th>
                      <th>Assigned To</th>
                      <th>Security</th>
                      <th>Encryption</th>
                      <th>Screen Lock</th>
                      <th>Antivirus</th>
                      <th>Return Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredDevices.length === 0 ? (
                      <tr>
                        <td colSpan="9">
                          No devices match your search or filters.
                        </td>
                      </tr>
                    ) : (
                      filteredDevices.map((device) => (
                        <tr key={device.id}>

                          <td>
                            <strong>{device.device_name}</strong>
                            <small>{device.serial_number}</small>
                          </td>

                          <td>{device.device_type}</td>

                          <td>{device.assigned_to || "Unassigned"}</td>

                          <td>
                            <span
                              className={`status ${
                                device.status === "Safe" ? "safe" : "unsafe"
                              }`}
                            >
                              {device.status}
                            </span>
                          </td>

                          <td>{device.disk_encrypted ? "Yes" : "No"}</td>

                          <td>{device.screen_lock ? "Yes" : "No"}</td>

                          <td>{device.antivirus_running ? "Yes" : "No"}</td>

                          <td>
                            {device.is_returned ? "Returned" : "Assigned"}
                          </td>

                          <td>
                            <button
                              className="edit-button"
                              onClick={() => {
                                setEditingDevice({ ...device });
                                setError("");
                                setMessage("");
                              }}
                              disabled={device.is_returned}
                            >
                              Edit Security
                            </button>

                            <button
                              className="return-button"
                              onClick={() => {
                                setReturningDevice(device);
                                setReturnNote("");
                                setError("");
                                setMessage("");
                              }}
                              disabled={device.is_returned}
                            >
                              Return Device
                            </button>

                            <button
                              className="history-button"
                              onClick={() => handleViewHistory(device)}
                            >
                              View History
                            </button>
                          </td>

                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

              </div>

            </>
          )}

        </section>

      </main>
    </div>
  );
}


// Main application: authentication and dashboard
function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };

    window.addEventListener(
      "deviceTrackerUnauthorized",
      handleUnauthorized
    );

    const verifyLogin = async () => {
      const token = localStorage.getItem("deviceTrackerToken");

      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
      } catch (error) {
        localStorage.removeItem("deviceTrackerToken");
        localStorage.removeItem("deviceTrackerUser");
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    };

    verifyLogin();

    return () => {
      window.removeEventListener(
        "deviceTrackerUnauthorized",
        handleUnauthorized
      );
    };
  }, []);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("deviceTrackerToken");
    localStorage.removeItem("deviceTrackerUser");
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="auth-loading">
        Checking authentication...
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Dashboard
      user={user}
      onLogout={handleLogout}
    />
  );
}

export default App;
