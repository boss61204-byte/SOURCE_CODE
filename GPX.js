// GPX uploader thing
const fileInput = document.getElementById("fileUpload");

if (fileInput) {
    fileInput.addEventListener("change", function (event) {
        const selectedFile = event.target.files[0];
        if (!selectedFile) return;

        if (!selectedFile.name.toLowerCase().endsWith(".gpx")) {
            alert("Please upload a GPX file only");
            return;
        }

        selectedFile.text().then(function (fileText) {
            sessionStorage.setItem("gpxData", fileText);
            sessionStorage.setItem("gpxFileName", selectedFile.name);
            window.location.href = "Dashboard.html";
        }).catch(function (err) {
            console.error("File read error:", err);
            alert("Could not read the GPX file.");
        });
    });
}


