import "./css/contactMenu.css";

export function AddContactMenu({
  open,
  setOpen,
  setOpenContact,
  setOpenAvatar,
  addContactPopupRef,
}) {
  function handleClick() {
    setOpenContact(true);
    setOpen(false);
  }

  function handleOpen() {
    setOpen((prev) => !prev);
    setOpenAvatar(false);
  }

  return (
    <>
      <div className="menu-container" ref={addContactPopupRef}>
        {open && (
          <div className="menu">
            <button className="menu-item" onClick={() => handleClick()}>
              Add to Contact
            </button>
          </div>
        )}
        <button className="fab" onClick={handleOpen}>
          +
        </button>
      </div>
    </>
  );
}
