import { useEffect, useRef, useState } from "react";
import "./css/chatting.css";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import SideBar from "./sideBar";
import AddContact from "./addContact";
import Skleton from "./skletonMessages";
import SessionLoader from "./loader";
import CloseOldSession from "./oldSessionLocked";
import { Toaster, toast } from "sonner";
import OfflinePage from "./offlinePage";
import API_URL from "../script";

export default function Chat() {
  const [authorized, setAuthorized] = useState(false);
  const [currentUser, setCurrentUser] = useState({});
  const [messages, setMessages] = useState([]);
  const [allcontacts, setAllContacts] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [closingOldSession, setClosingOldSession] = useState(false);
  const [session, setSession] = useState(true);
  const [lastMessages, setLastMessages] = useState([]);
  const [isOnline, setIsOnline] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [contactImages, setContactImages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [typingSender, setTypingSender] = useState(new Set());
  const [drafts, setDrafts] = useState({});

  const navigate = useNavigate();

  //Add Contact Component state variables
  const [openContact, setOpenContact] = useState(false);

  //Reference for text area
  const messageInputRef = useRef(null);

  //Setting up socket connection when user loggedin
  const socketRef = useRef();

  //Add user ref for not closing when user clicks outside popups
  const addContactRef = useRef(null);

  //ref for scrolling
  const bottomRef = useRef();

  //Checking Internet Status
  const [isInternet, setIsInternet] = useState(navigator.onLine);

  //Socket Connection
  useEffect(() => {
    socketRef.current = io(`${API_URL}`, {
      withCredentials: true,
    });

    socketRef.current.on("connect_error", (err) => {
      console.log(err.message);
      navigate("/");
    });

    return () => socketRef.current.disconnect();
  }, [authorized, navigate]);

  //Not closing contact when user clicks outside popup
  useEffect(() => {
    function handleClickOutside(event) {
      const clickedInsideAddContact = addContactRef.current?.contains(
        event.target,
      );
      if (!clickedInsideAddContact) {
        setOpenContact(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  //Authenticating User
  useEffect(
    function () {
      async function authenticateUser() {
        try {
          const accessToken = await fetch(`${API_URL}/session`, {
            method: "GET",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
          });
          const accessData = await accessToken.json();
          console.log(accessData);
          if (accessData.isAuthenticated) {
            setSession(false);
            setAuthorized(accessData.isAuthenticated);
          } else {
            navigate("/");
          }
        } catch (error) {
          console.log("Session error", error);
        } finally {
          setLoading(false);
        }
      }
      authenticateUser();
    },
    [navigate, currentUser.email],
  );

  //me endpoint
  useEffect(
    function () {
      if (!authorized) return;
      async function getUserDetails() {
        try {
          const userDetails = await fetch(`${API_URL}/me`, {
            method: "GET",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
          });
          const userData = await userDetails.json();

          setCurrentUser(userData);
          setAllContacts(userData.contacts);
        } catch (error) {
          console.log("Me Error", error);
        }
      }
      getUserDetails();
    },
    [authorized],
  );

  //getting all messages
  useEffect(
    function () {
      if (!authorized) return;
      async function getAllMessage() {
        if (!selectedUser) return;
        try {
          setLoading(true);
          const getAllMessages = await fetch(`${API_URL}/getMessages`, {
            method: "POST",
            credentials: "include",
            body: JSON.stringify({ selectedUser }),
            headers: {
              "Content-Type": "application/json",
            },
          });
          const allMessages = await getAllMessages.json();
          setMessages(allMessages.userData);
        } catch (error) {
          console.log("All Messages error", error);
        } finally {
          setLoading(false);
        }
      }
      getAllMessage();
    },
    [selectedUser, authorized],
  );

  //Receiving Messages
  useEffect(() => {
    if (!authorized) return;

    const handleReceiveMessage = (data) => {
      setMessages((prev) => [
        ...prev,
        {
          sender: data.senderId,
          receiver: data.receiverId,
          message: data.message,
          timestamp: data.timestamp,
        },
      ]);

      //updating last message in receiver's view
      setLastMessages((prev) =>
        prev.map((chat) =>
          chat.email === data.senderId
            ? {
                ...chat,
                lastMessage: {
                  message: data.message,
                  timestamp: data.timestamp,
                },
              }
            : chat,
        ),
      );
    };

    socketRef.current.on("receive_message", handleReceiveMessage);

    return () => {
      socketRef.current.off("receive_message", handleReceiveMessage);
    };
  }, [authorized]);

  //Checking online Status in APP
  useEffect(() => {
    if (!authorized) return;

    const handlePresence = (onlineUsers) => {
      setIsOnline((prevSet) => {
        const newUsers = new Set(prevSet);
        newUsers.add(onlineUsers);
        return newUsers;
      });
    };

    const handleRemovePresence = (removeUser) => {
      setIsOnline((prevSet) => {
        const newUsers = new Set(prevSet);
        newUsers.delete(removeUser);
        return newUsers;
      });
    };

    //Closing Old Session
    socketRef.current.on("force_logout", () => {
      setClosingOldSession(true);
    });

    //Profile Update
    socketRef.current.on("profile_update", (data) => {
      setAllContacts((prev) =>
        prev.map((contact) =>
          contact.email === data.email
            ? { ...contact, imageId: data.imageId }
            : contact,
        ),
      );
    });

    //New Contact Added
    socketRef.current.on("new-contact", (data) => {
      setAllContacts((prev) => [
        ...prev,
        { name: data.name, email: data.email, imageId: data.imageId },
      ]);

      setIsOnline((prevSet) => {
        const newUsers = new Set(prevSet);
        newUsers.add(data.email);
        return newUsers;
      });
    });

    socketRef.current.on("presence_changed", handlePresence);

    socketRef.current.on("remove_presence", handleRemovePresence);

    return () => {
      socketRef.current.off("presence_changed", handlePresence);
      socketRef.current.off("remove_presence", handleRemovePresence);
      socketRef.current.off("force_logout");
      socketRef.current.off("new-contact");
    };
  }, [authorized, setClosingOldSession]);

  //Message sending function
  function sendMessage() {
    const message = drafts[selectedUser] || "";

    if (!message.trim()) return;

    const now = new Date();

    socketRef.current.emit("private_message", {
      receiverId: selectedUser,
      message,
      timestamp: now.toISOString(),
    });

    setMessages((prev) => [
      ...prev,
      {
        sender: currentUser.email,
        message,
        receiver: selectedUser,
        timestamp: now.toISOString(),
      },
    ]);

    //updating last message in senders's view
    setLastMessages((prev) =>
      prev.map((chat) =>
        chat.email === selectedUser
          ? {
              ...chat,
              lastMessage: {
                message,
                timestamp: now.toISOString(),
              },
            }
          : chat,
      ),
    );
    setDrafts((prev) => ({
      ...prev,
      [selectedUser]: "",
    }));

    if (messageInputRef.current) {
      messageInputRef.current.style.height = "auto";
    }
  }

  //Changing height of input text when selected user is changed
  useEffect(() => {
    if (messageInputRef.current) {
      messageInputRef.current.style.height = "auto";
      messageInputRef.current.style.height = `${messageInputRef.current.scrollHeight}px`;
    }
  }, [selectedUser]);

  //Typing Functionality Receiver
  useEffect(() => {
    if (!authorized) return;

    const typingTimeouts = new Map();

    const handleTyping = ({ senderId }) => {
      setTyping(true);
      setTypingSender((prev) => {
        const newUser = new Set(prev);
        newUser.add(senderId);
        return newUser;
      });

      //Deleting old timer if the same user has typed again
      clearTimeout(typingTimeouts.get(senderId));

      //Deleting after 2sec
      const timeout = setTimeout(() => {
        setTyping(false);
        setTypingSender((prev) => {
          const delUser = new Set(prev);
          delUser.delete(senderId);
          return delUser;
        });

        typingTimeouts.delete(senderId);
      }, 2000);

      typingTimeouts.set(senderId, timeout);
    };

    socketRef.current.on("typing_receiver", handleTyping);

    return () => {
      typingTimeouts.forEach((timeout) => clearTimeout(timeout));
      typingTimeouts.clear();
      socketRef.current.off("typing_receiver", handleTyping);
    };
  }, [authorized]);

  //Typing functionality Sender
  useEffect(() => {
    if (!authorized) return;

    const message = drafts[selectedUser] || "";

    if (!message.trim()) return;

    socketRef.current.emit("typing_sender", {
      receiverId: selectedUser,
    });
  }, [drafts, selectedUser, authorized]);

  //Scrolling till Bottom of message
  useEffect(() => {
    if (!selectedUser) return;
    bottomRef.current.scrollTop = bottomRef.current.scrollHeight;
  }, [messages, selectedUser]);

  //Checking user is Conneted to Internet
  useEffect(() => {
    function handleOnline() {
      setIsInternet(true);
    }

    function handleOffline() {
      setIsInternet(false);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [isInternet]);

  const selectedContact = allcontacts.find(
    (user) => user.email === selectedUser,
  );

  const userMessages = messages.filter(
    (msg) =>
      (msg.sender === currentUser.email && msg.receiver === selectedUser) ||
      (msg.sender === selectedUser && msg.receiver === currentUser.email),
  );

  const selectedContactImage = contactImages.find(
    (contact) => contact.email === selectedUser,
  );

  if (session) {
    return <SessionLoader />;
  }

  if (closingOldSession) {
    return <CloseOldSession />;
  }

  if (!isInternet) {
    return <OfflinePage />;
  }

  return (
    <>
      {authorized ? (
        <div className="chat-page">
          <Toaster position="top-right" />
          <div className="chat-container">
            <SideBar
              currentUser={currentUser}
              setCurrentUser={setCurrentUser}
              allcontacts={allcontacts}
              setAllContacts={setAllContacts}
              selectedUser={selectedUser}
              setSelectedUser={setSelectedUser}
              lastMessages={lastMessages}
              setLastMessages={setLastMessages}
              setOpenContact={setOpenContact}
              toast={toast}
              contactImages={contactImages}
              setContactImages={setContactImages}
              typingSender={typingSender}
            />

            {/* Chatting */}
            {openContact ? (
              <AddContact
                openContact={openContact}
                setOpenContact={setOpenContact}
                setAllContacts={setAllContacts}
                addContactRef={addContactRef}
              />
            ) : (
              ""
            )}
            {selectedContact && (
              <div className="chat-window">
                <div className="chat-header">
                  <button
                    className="back-btn"
                    onClick={() => setSelectedUser("")}
                  >
                    ←
                  </button>
                  <div className="avatar">
                    {selectedContactImage.imageUrl ? (
                      <img src={selectedContactImage.imageUrl} alt="Avatar" />
                    ) : (
                      selectedContact?.name?.at(0)
                    )}
                  </div>
                  <div>
                    <h3>{selectedContact.name}</h3>
                    {isOnline.has(selectedContact.email) ? (
                      <div className="status">
                        <span className="online-dot"></span>
                        <span className="online-text">Online</span>
                      </div>
                    ) : (
                      <span>Offline</span>
                    )}
                  </div>
                </div>

                <div className="messages" ref={bottomRef}>
                  {loading ? (
                    <>
                      <Skleton />
                      <Skleton />
                    </>
                  ) : (
                    userMessages.map((msg, i) => (
                      <div
                        key={i}
                        className={`message ${msg.sender === currentUser.email ? "sent" : "received"}`}
                      >
                        {msg.message}
                        <div className="message-time">
                          {new Date(msg.timestamp).toLocaleTimeString("en-US", {
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                {typing && (
                  <div className={"typing-indicator-chatting"}>
                    <span></span>
                    <span></span>
                    <span></span>
                    <p></p>
                  </div>
                )}

                <div className="message-box">
                  <textarea
                    ref={messageInputRef}
                    id="text"
                    type="text"
                    placeholder="Type a message..."
                    value={drafts[selectedUser] || ""}
                    onChange={(e) => {
                      const value = e.target.value;

                      setDrafts((prev) => ({
                        ...prev,
                        [selectedUser]: value,
                      }));

                      e.target.style.height = "auto";
                      e.target.style.height = `${e.target.scrollHeight}px`;
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                  />

                  <button className="send-button" onClick={sendMessage}>
                    Send
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
