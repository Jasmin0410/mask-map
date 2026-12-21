import React from "react";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "./style/style.scss";
import "./style/reset.css";
import MaskMap from "./Component/MaskMap";
import NavBar from "./Component/NavBar";
import { useMaskData } from "./useMaskData";

function App() {
  const { stores, failed } = useMaskData();

  return (
    <div className="container">
      <NavBar stores={stores} failed={failed} />
      <MaskMap stores={stores} />
    </div>
  );
}

export default App;
