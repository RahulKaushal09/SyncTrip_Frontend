'use client';

import React from 'react';
import '../../../styles/appPushing.css';
import { appStoreUrl, playStoreUrl, type StoreTrack } from '@/lib/storeLinks';
import { redirectToStore } from '@/utils/redirectToStore';
import styles from './AppPushingSection.module.css';

interface SyncTripAppPushingSectionProps {
    /** Set on a location page, e.g. "Shoja": the headline then talks about that place. */
    placeName?: string;
    slug?: string;
}

const SyncTripAppPushingSection = ({ placeName, slug }: SyncTripAppPushingSectionProps) => {
    const track: StoreTrack = slug
        ? { campaign: 'location_page', term: `location/${slug}`, content: 'app_section' }
        : { campaign: 'site_home', term: 'home', content: 'app_section' };

    return (
        <section className={styles.wrap} aria-labelledby="get-the-app">
            <div className={styles.card}>
                <div className={styles.copy}>
                    <h2 id="get-the-app" className={styles.title}>
                        {placeName ? <>Going to {placeName}?<br />Find your people first.</> : <>Find your people.<br />Any plan, any day.</>}
                    </h2>
                    <p className={styles.text}>
                        {placeName
                            ? 'Make a plan or join one in the SyncTrip app, and get to know your group before you go.'
                            : 'Trips, rides, movies, sports or just chai. Make a plan or join one in the SyncTrip app.'}
                    </p>
                    {/* Phones get one button that opens the right store; bigger screens show both. */}
                    <button type="button" className={`${styles.btn} ${styles.onPhone}`} onClick={() => redirectToStore(track)}>
                        Get the app
                    </button>
                    <div className={styles.stores}>
                        <a className={styles.btn} href={playStoreUrl(track)} target="_blank" rel="noopener noreferrer">Get it for Android</a>
                        <a className={`${styles.btn} ${styles.light}`} href={appStoreUrl(track)} target="_blank" rel="noopener noreferrer">Get it for iPhone</a>
                    </div>
                </div>
                <img className={styles.photo} src="/home/meetup-group.webp" width={1200} height={760} loading="lazy" decoding="async" alt="A group at a SyncTrip meetup, smiling and making peace signs" />
            </div>
        </section>
    );
};

export default SyncTripAppPushingSection;
