import React, { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import * as L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import marker from "../style/img/marker.svg";
import phone from "../style/img/phone.svg";
import { GetMaskData, blueIcon } from "./common/GetData";

const maskStatus = (n) => (n === 0 ? "soldout" : "stock");

const storePopupHTML = (props) =>
  `<div>
    <div class="store-name">${props.name}</div>
    <div class="store-info">
      <img class="icon" src="${marker}" />${props.address}
    </div>
    <div class="store-info">
      <img class="icon" src="${phone}" />${props.phone}
    </div>
    <div class="mask-status">
      <div class='popup mask-item ${maskStatus(props.mask_adult)}'>大人: ${props.mask_adult}</div>
      <div class='popup mask-item ${maskStatus(props.mask_child)}'>小孩: ${props.mask_child}</div>
    </div>
  </div>`;

function MaskMap() {
  const location = useSelector((state) => state);
  const mapRef = useRef(null);
  const storedataRef = useRef([]);
  const initialLocation = useRef(location);

  useEffect(() => {
    const map = L.map("map", { center: initialLocation.current, zoom: 16 });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const cluster = new MarkerClusterGroup().addTo(map);
    const markers = new Map(); // store id -> marker
    let disposed = false;

    const importData = async () => {
      const data = await GetMaskData();
      // Keep the current markers if this refresh failed
      if (!data || disposed) return;
      storedataRef.current = data;

      // Update markers in place, so that an open popup survives the refresh
      const stale = new Map(markers);
      const added = [];
      data.forEach(({ properties, geometry }) => {
        const [lon, lat] = geometry.coordinates;
        const html = storePopupHTML(properties);
        const existing = markers.get(properties.id);
        if (existing?.getLatLng().equals([lat, lon])) {
          existing.setPopupContent(html);
          stale.delete(properties.id);
          return;
        }
        const newMarker = L.marker([lat, lon], { icon: blueIcon }).bindPopup(
          html,
          { closeButton: false },
        );
        markers.set(properties.id, newMarker);
        added.push(newMarker);
      });
      stale.forEach((oldMarker, id) => {
        if (markers.get(id) === oldMarker) markers.delete(id);
      });
      cluster.removeLayers([...stale.values()]);
      cluster.addLayers(added);
    };

    importData();
    const timer = setInterval(importData, 60000);
    return () => {
      disposed = true;
      clearInterval(timer);
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.panTo(location);

    const centerStore = storedataRef.current.find(
      (store) =>
        store.geometry.coordinates[1] === location[0] &&
        store.geometry.coordinates[0] === location[1],
    );

    if (centerStore) {
      map.setView(location, 18);
      L.popup()
        .setLatLng(location)
        .setContent(storePopupHTML(centerStore.properties))
        .openOn(map);
    }
  }, [location]);

  return <div id="map"></div>;
}

export default MaskMap;
