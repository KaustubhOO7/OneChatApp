import { useRef } from "react";
import "./css/avatardropdown.css";
import API_URL from "../script";

export function AvatarDropDown({
  setOpenAvatar,
  navigate,
  setCurrentUser,
  toast,
  setAllContacts,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (file) {
      const formData = new FormData();
      formData.append("image", file);

      const toastId = toast.loading("Uploading image...");

      try {
        const res = await fetch(`${API_URL}/uploadAvatar`, {
          method: "PUT",
          credentials: "include",
          body: formData,
        });
        const data = await res.json();
        if (data.status === "200") {
          toast.success("Image uploaded!", {
            id: toastId,
          });

          setCurrentUser((prev) => ({ ...prev, imageId: data.imageId }));

          setOpenAvatar(false);
        } else if (data.status === "404") {
          toast.error("Upload failed", {
            id: toastId,
          });
          setOpenAvatar(false);
        } else {
          toast.error(data.message, {
            id: toastId,
          });
          setOpenAvatar(false);
        }
      } catch (error) {
        console.log("Image upload Error", error.message);
      }
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current.click();
  };

  async function handleLogOut() {
    try {
      const toastId = toast.loading("Logging Out...");

      const response = await fetch(`${API_URL}/logout`, {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        setOpenAvatar(false);
        toast.success("Logged Out!", {
          id: toastId,
        });

        setTimeout(() => {
          navigate("/");
        }, 100);
      }
    } catch (error) {
      console.error("Logging out error", error.message);
    }
  }
  return (
    <div className="avatar-dropdown">
      <div className="avatar-menu">
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleFileChange}
          style={{ display: "none" }}
        />
        <button className="avatar-menu-item" onClick={handleButtonClick}>
          Profile Picture
        </button>
        <button className="avatar-menu-item" onClick={handleLogOut}>
          Logout
        </button>
      </div>
    </div>
  );
}
