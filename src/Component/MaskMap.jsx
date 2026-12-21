import React, { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import * as L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import marker from "../style/img/marker.svg";
import phone from "../style/img/phone.svg";
import { blueIcon } from "./common/GetData";

const maskStatus = (n) => (n === 0 ? "soldout" : "stock");

// Store data comes from a third party, so it must not be parsed as HTML
const escapeHTML = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

const storePopupHTML = (props) =>
  `<div>
    <div class="store-name">${escapeHTML(props.name)}</div>
    <div class="store-info">
      <img class="icon" src="${marker}" />${escapeHTML(props.address)}
    </div>
    <div class="store-info">
      <img class="icon" src="${phone}" />${escapeHTML(props.phone)}
    </div>
    <div class="mask-status">
      <div class='popup mask-item ${maskStatus(props.mask_adult)}'>大人: ${escapeHTML(props.mask_adult)}</div>
      <div class='popup mask-item ${maskStatus(props.mask_child)}'>小孩: ${escapeHTML(props.mask_child)}</div>
    </div>
  </div>`;

function MaskMap({ stores }) {
  const location = useSelector((state) => state);
  const mapRef = useRef(null);
  const clusterRef = useRef(null);
  const storesRef = useRef(stores);
  const initialLocation = useRef(location);

  useEffect(() => {
    const map = L.map("map", { center: initialLocation.current, zoom: 16 });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    clusterRef.current = new MarkerClusterGroup().addTo(map);

    return () => map.remove();
  }, []);

  useEffect(() => {
    storesRef.current = stores;
    clusterRef.current.clearLayers();
    clusterRef.current.addLayers(
      stores.map(({ properties, geometry }) => {
        const [lon, lat] = geometry.coordinates;
        return L.marker([lat, lon], { icon: blueIcon }).bindPopup(
          storePopupHTML(properties),
          { closeButton: false },
        );
      }),
    );
  }, [stores]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.panTo(location);

    const centerStore = storesRef.current.find(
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
