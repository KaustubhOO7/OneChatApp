import { useEffect, useRef, useState } from "react";
import { AddContactMenu } from "./contactMenu";
import "./css/sideBar.css";
import { useNavigate } from "react-router-dom";
import { AvatarDropDown } from "./avatardropdown";
import API_URL from "../script";

export default function SideBar({
  currentUser,
  setCurrentUser,
  allcontacts,
  setAllContacts,
  selectedUser,
  setSelectedUser,
  lastMessages,
  setLastMessages,
  setOpenContact,
  toast,
  contactImages,
  setContactImages,
  typingSender,
}) {
  const [searchBox, setSearchBox] = useState("");
  const [open, setOpen] = useState(false);
  const [openAvatar, setOpenAvatar] = useState(false);
  const [image, setImage] = useState("");

  //ref for closing all Popups
  const avatarPopupRef = useRef(null);
  const addContactPopupRef = useRef(null);

  const navigate = useNavigate();

  const filteredUsers = allcontacts.filter((user) =>
    user.name.toLowerCase().includes(searchBox.toLowerCase()),
  );

  //Filtering out contacts which has no image (Coming from Get Contacts avatar)
  const contactImage = contactImages.filter(
    (contact) => contact.imageUrl !== undefined,
  );

  //Closing all popups
  useEffect(() => {
    function handleClickOutside(event) {
      const clickedInsideProfile = avatarPopupRef.current?.contains(
        event.target,
      );

      const clickedInsideAddContactPopup = addContactPopupRef.current?.contains(
        event.target,
      );

      if (!clickedInsideProfile && !clickedInsideAddContactPopup) {
        setOpen(false);
        setOpenAvatar(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  //Last Message
  useEffect(() => {
    async function getLastMessage() {
      try {
        if (allcontacts.length === 0) return;

        const response = await fetch(`${API_URL}/lastMessages`, {
          method: "POST",
          credentials: "include",
          body: JSON.stringify({
            allcontacts,
          }),
          headers: {
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        setLastMessages(data);
      } catch (error) {
        console.log("Error :-", error);
      }
    }

    getLastMessage();
  }, [allcontacts, setLastMessages]);

  //Getting Current User Avatar
  useEffect(
    function () {
      if (!currentUser.imageId) return;
      async function getUserAvatar() {
        try {
          const res = await fetch(
            `${API_URL}/getAvatar/${currentUser.email}/${currentUser.imageId}`,
            {
              method: "GET",
              credentials: "include",
            },
          );

          if (res.ok) {
            const blob = await res.blob();
            const imageUrl = URL.createObjectURL(blob);
            console.log(imageUrl);
            setImage(imageUrl);
          } else {
            toast.error("Error while adding Image !");
          }
        } catch (error) {
          console.log("Getting Avatar error", error.message);
        }
      }
      getUserAvatar();
    },
    [currentUser, toast],
  );

  //Get Contacts avatar
  useEffect(
    function () {
      async function contactAvatar() {
        const contactWithImages = await Promise.all(
          allcontacts.map(async (contact) => {
            if (!contact.imageId) return contact;
            const res = await fetch(
              `${API_URL}/getAvatar/${currentUser.email}/${contact.imageId}`,
              {
                credentials: "include",
              },
            );
            if (res.ok) {
              const blob = await res.blob();
              const imageUrl = URL.createObjectURL(blob);
              console.log("Image URL for Contact", imageUrl);
              return {
                ...contact,
                imageUrl,
              };
            }
          }),
        );
        setContactImages(contactWithImages);
      }
      contactAvatar();
    },
    [allcontacts, currentUser.email, setContactImages],
  );

  // useEffect(() => {
  //   console.log("COntact Images", contactImages);
  // }, [contactImages]);

  function toggleActiveAndSelect(email) {
    if (selectedUser === email) {
      setSelectedUser("");
    } else {
      setSelectedUser(email);
    }
  }

  function handleAvatar() {
    setOpenAvatar((prev) => !prev);
    setOpen(false);
  }

  return (
    <div className="sidebar">
      <div className="profile">
        {/* Profile Avatar + Logout Popup */}

        <div className="profile-avatar-container" ref={avatarPopupRef}>
          <div className="profile-avatar" onClick={handleAvatar}>
            {currentUser.imageId ? (
              <img src={image ? image : null} alt="Profile" />
            ) : currentUser.name ? (
              currentUser.name.at(0)
            ) : (
              ""
            )}
          </div>

          {/* Profile Image Popup */}
          {openAvatar && (
            <AvatarDropDown
              setOpenAvatar={setOpenAvatar}
              navigate={navigate}
              setCurrentUser={setCurrentUser}
              toast={toast}
              setAllContacts={setAllContacts}
            />
          )}
        </div>

        {/* +(Plus) Popup */}
        {
          <AddContactMenu
            open={open}
            setOpen={setOpen}
            setOpenContact={setOpenContact}
            setOpenAvatar={setOpenAvatar}
            addContactPopupRef={addContactPopupRef}
          />
        }

        <div className="profile-details">
          <h3>{currentUser.name}</h3>

          <div className="status">
            <span className="online-dot"></span>

            <span className="online-text">Online</span>
          </div>
        </div>
      </div>

      {/* Search Box */}
      <div className="search-box">
        <input
          type="text"
          placeholder="Search chats..."
          value={searchBox}
          onChange={(e) => setSearchBox(e.target.value)}
        />
      </div>

      <div className="chat-list">
        {filteredUsers.map((user, index) => (
          <div
            key={user.email}
            className={`chat-item ${
              selectedUser === user.email ? "active" : ""
            }`}
            onClick={() => toggleActiveAndSelect(user.email)}
          >
            <div className="avatar">
              {index < contactImage.length ? (
                contactImage[index].email === user.email ? (
                  <img src={contactImage[index].imageUrl} alt="Avatar" />
                ) : (
                  ""
                )
              ) : (
                user.name.at(0)
              )}
            </div>

            <div className="chat-info">
              <h4>{user.name}</h4>

              <p>
                {lastMessages.length === 0 ? (
                  "Loading..."
                ) : typingSender.has(user.email) ? (
                  <span>Typing...</span>
                ) : (
                  lastMessages.map((msg) => {
                    if (msg.email === user.email) {
                      return msg.lastMessage === null
                        ? "No Messages"
                        : msg.lastMessage.message;
                    }
                    return "";
                  })
                )}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
