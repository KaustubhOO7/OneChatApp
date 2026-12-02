import { useState } from "react";
import "./css/addContact.css";
import { Toaster, toast } from "sonner";
import API_URL from "../script";

export default function AddContact({
  openContact,
  setOpenContact,
  setAllContacts,
  addContactRef,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [lockAdd, setLockAdd] = useState(false);

  function handleClear() {
    setName("");
    setEmail("");
  }

  function onClose() {
    setOpenContact(false);
  }

  async function addUser() {
    try {
      if (!email.trim() || !name.trim()) {
        toast.error("Please fill all the required fields!");
        return;
      }

      setLockAdd(true);

      const response = await fetch(`${API_URL}/addUser`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email }),
      });
      const data = await response.json();
      console.log("Data", data);
      if (data.status === "200") {
        toast.success("Contact Added!");

        setAllContacts((prev) => [
          ...prev,
          {
            name: data.userData.name,
            email: data.userData.email,
            imageId: data.userData.imageId,
          },
        ]);
        setTimeout(() => {
          setOpenContact(false);
        }, 500);
      } else if (data.status === "409") {
        toast.error("Contact already exists");
        setLockAdd(false);
      } else {
        toast.error("User with this email address does not exists");
        setLockAdd(false);
      }
    } catch (error) {
      console.error("Add User error ", error.message);
      setLockAdd(false);
    }
  }

  return (
    <>
      <Toaster position="top-right" />
      <div className="add-contact-overlay">
        <div className="add-contact-box" ref={addContactRef}>
          <button className="close-btn" onClick={onClose}>
            &times;
          </button>

          <h3>Add Contact</h3>

          <div className="input-group">
            <input
              type="text"
              placeholder=" "
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <label>Name</label>
          </div>

          <div className="input-group">
            <input
              type="email"
              placeholder=" "
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label>Email</label>
          </div>

          <div className="contact-buttons">
            <button className="add-btn" onClick={addUser} disabled={lockAdd}>
              {lockAdd ? (
                <span className="button-spinner-addContact"></span>
              ) : (
                "Add"
              )}
            </button>

            <button className="clear-btn" onClick={handleClear}>
              Clear
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
