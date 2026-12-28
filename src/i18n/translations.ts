import { AppLanguage, ReactionType } from '../types';

export interface TranslationDictionary {
  common: {
    brandName: string;
    brandShort: string;
    close: string;
    cancel: string;
    save: string;
    done: string;
    delete: string;
    cancelShort: string;
    edit: string;
    send: string;
    seeAll: string;
    justNow: string;
    founderAdmin: string;
    verifiedAccount: string;
    gallery: string;
    camera: string;
    photoTooLarge: string;
    photoOnly: string;
    photoReadError: string;
  };
  nav: {
    mainLabel: string;
    mobileLabel: string;
    home: string;
    reels: string;
    market: string;
    chat: string;
    profile: string;
    search: string;
    closeSearch: string;
    searchPlaceholder: string;
    createNew: string;
    menuSettings: string;
    refresh: string;
    notificationsBell: string;
  };
  subNav: {
    publicFeed: string;
    groupsCount: (count: number) => string;
    friendsCount: (count: number) => string;
  };
  sidebar: {
    postsCount: (count: number) => string;
    savedCount: (count: number) => string;
    saved: string;
    settings: string;
    suggestedFriends: string;
    mutualFriends: (count: number) => string;
    communityGroups: string;
    membersCount: (count: string) => string;
  };
  login: {
    tagline: string;
    subtitle: string;
    coverAlt: string;
    featureLive: string;
    featureGroups: string;
    featureReels: string;
    featureMarket: string;
    joinHeading: string;
    joinSub: string;
    nameLabel: string;
    namePlaceholder: string;
    contactLabel: string;
    contactPlaceholder: string;
    nameRequired: string;
    contactRequired: string;
    submitBtn: string;
    orDivider: string;
    demoBtn: string;
    switchToLight: string;
    switchToDark: string;
    defaultBio: string;
    adminBio: string;
  };
  createMenu: {
    dialogLabel: string;
    title: string;
    subtitle: string;
    createPostTitle: string;
    createPostSub: string;
    openCameraTitle: string;
    openCameraSub: string;
    uploadStudioTitle: string;
    uploadStudioSub: string;
    addStoryTitle: string;
    addStorySub: string;
    createReelTitle: string;
    createReelSub: string;
    goLiveTitle: string;
    goLiveSub: string;
  };
  appMenu: {
    dialogLabel: string;
    title: string;
    seeProfile: string;
    dashboardTitle: string;
    dashboardMeta: (posts: number, views: string) => string;
    savedTitle: string;
    savedMeta: (count: number) => string;
    groupsTitle: string;
    groupsMeta: (count: number) => string;
    marketTitle: string;
    marketMeta: (count: number) => string;
    languageTitle: string;
    languageSub: string;
    hindiLabel: string;
    englishLabel: string;
    darkModeTitle: string;
    darkModeOn: string;
    darkModeOff: string;
    on: string;
    off: string;
    privacySettingsTitle: string;
    privacySettingsSub: string;
    logout: string;
  };
  stories: {
    sectionLabel: string;
    createStory: string;
    addStoryTitle: string;
    previewAlt: string;
    captionLabel: string;
    captionPlaceholder: string;
    captionRequired: string;
    shareStoryBtn: string;
    storyOf: (name: string) => string;
    closeStory: string;
    prevStory: string;
    nextStory: string;
    replyPlaceholder: (name: string) => string;
    replyAria: string;
    replySentToast: (name: string) => string;
    replyPrefix: string;
  };
  composer: {
    sectionLabel: string;
    placeholder: string;
    ariaLabel: string;
    previewAlt: string;
    cropEditBtn: string;
    removeMedia: string;
    camera: string;
    photo: string;
    video: string;
    live: string;
    postBtn: string;
    videoOnly: string;
    videoTooLarge: string;
    unsupportedFormat: string;
    uploadingStatus: (percent: number) => string;
    uploadSuccess: string;
    uploadError: string;
  };
  postCard: {
    pinnedBanner: string;
    savedBadge: string;
    optionsAria: string;
    editCancel: string;
    editSave: string;
    editedTag: string;
    viewFullPhoto: (name: string) => string;
    sharedPhotoAlt: (name: string) => string;
    reactionsCount: (count: number) => string;
    commentsCount: (count: number) => string;
    chooseReaction: string;
    like: string;
    moreReactions: string;
    comment: string;
    share: string;
    copied: string;
    commentPlaceholder: string;
    commentAria: string;
    menuTitle: string;
    savePost: string;
    removeSavedPost: string;
    pinPost: string;
    unpinPost: string;
    copyTextLink: string;
    editPost: string;
    deletePost: string;
    deleteConfirm: string;
    muteVideoAria: string;
    unmuteVideoAria: string;
    commentsModalTitle: (count: number) => string;
    noCommentsYet: string;
    videoUnavailable: string;
    videoRetryBtn: string;
    videoLoading: string;
    reactionsModalTitle: string;
    allReactionsTab: string;
    noReactionsYet: string;
    addFriend: string;
    friendAdded: string;
    youLabel: string;
    viewReactionsAria: (count: number) => string;
  };
  reactions: Record<ReactionType, string>;
  feed: {
    noSearchPosts: (query: string) => string;
    noPosts: string;
    resetSearch: string;
    liveSummaryPrefix: string;
    liveDurationSuffix: string;
    postPublishedNotif: string;
    friendAddedNotif: (name: string) => string;
    friendRequestSentNotif: (name: string) => string;
    newCommentNotif: (name: string) => string;
    reelPublishedNotif: string;
    marketListedNotif: (title: string) => string;
    groupJoinedNotif: (name: string) => string;
    groupCreatedNotif: (name: string) => string;
    storyAddedNotif: string;
    liveEndedNotif: string;
    sellerChatMessage: (title: string, price: string) => string;
  };
  cameraModal: {
    photoDialogLabel: string;
    liveDialogLabel: string;
    bgAlt: string;
    unavailableError: string;
    permissionError: string;
    galleryLoadError: string;
    cameraTemporarilyOff: string;
    startingCamera: string;
    retryingCamera: string;
    enableRetryBtn: string;
    demoModeBadge: string;
    demoCaptureHint: string;
    inAppCameraTitle: string;
    backLabel: string;
    frontLabel: string;
    flipAria: string;
    flipBtn: string;
    closeAria: string;
    chooseGallery: string;
    loadingGallery: string;
    captureAria: string;
    startRecordAria: string;
    stopRecordAria: string;
    photoModeBtn: string;
    videoModeBtn: string;
    openNativeCamera: string;
    selfieBtn: string;
    backBtn: string;
    captureHint: string;
    liveTitleDefault: string;
    liveTitlePlaceholder: string;
    liveTitleLabel: string;
    micLabel: string;
    micMuted: string;
    muteMicAria: string;
    unmuteMicAria: string;
    camLabel: string;
    camOff: string;
    turnOnCamAria: string;
    turnOffCamAria: string;
    endAndPostLive: string;
    snapshotLabel: (name: string) => string;
    liveEndedTag: string;
    permissionDeniedTitle: string;
    permissionDeniedDesc: string;
    insecureContextError: string;
    hardwareBusyError: string;
    noCameraError: string;
    initFailedError: string;
    switchUnavailableError: string;
    micDeniedNotice: string;
    allowMicBtn: string;
    tapToStartBtn: string;
    captureFailedError: string;
    recordFailedError: string;
    unsupportedFormatError: string;
    fileTooLargeError: string;
    retakeBtn: string;
    uploadBtn: string;
    uploadingProgress: (percent: number) => string;
    uploadFailedError: string;
    uploadSuccessMsg: string;
    previewCaptionPlaceholder: string;
    photoPreviewTitle: string;
    videoPreviewTitle: string;
    qualityMaxBtn: string;
    quality1080Btn: string;
    quality720Btn: string;
    qualityCycleAria: string;
    torchOnAria: string;
    torchOffAria: string;
    gridOnAria: string;
    gridOffAria: string;
    timerCycleAria: string;
    timerOffLabel: string;
    timerSecondsLabel: (seconds: number) => string;
    exposureAria: string;
    exposureLabel: string;
    zoomLabel: string;
    editPhotoBtn: string;
    focusLockedLabel: string;
    compressedSizeLabel: (mb: string) => string;
    videoSizeLabel: (mb: string) => string;
    emptyFileError: string;
  };
  photoStudio: {
    dialogLabel: string;
    title: string;
    loading: string;
    zoom: string;
    brightness: string;
    rotate90: string;
    flip: string;
    reset: string;
    aspects: {
      original: string;
      square: string;
      ratio43: string;
      ratio169: string;
    };
    filters: {
      normal: string;
      bright: string;
      bw: string;
      warm: string;
      vintage: string;
    };
  };
  lightbox: {
    photoOf: (name: string) => string;
    closePhoto: string;
  };
  reels: {
    sectionLabel: string;
    title: string;
    availableCount: (count: number) => string;
    addBtn: string;
    uploadShortBtn: string;
    recordCameraBtn: string;
    recordShortBtn: string;
    uploadFirstBtn: string;
    forYouTab: string;
    followingTab: string;
    followingEmptyTitle: string;
    followingEmptyHint: string;
    switchToForYouBtn: string;
    noSearchReels: (query: string) => string;
    noReels: string;
    noReelsHint: string;
    reelAlt: (name: string, caption: string) => string;
    deleteReelAria: string;
    shareReelAria: string;
    copied: string;
    share: string;
    modalTitle: string;
    chooseMedia: string;
    emptyPreviewPlaceholder: string;
    previewAlt: string;
    captionLabel: string;
    captionPlaceholder: string;
    captionRequired: string;
    videoRequired: string;
    mediaTypeError: string;
    mediaSizeError: string;
    postBtn: string;
  };
  market: {
    sectionLabel: string;
    title: string;
    availableCount: (count: number) => string;
    sellBtn: string;
    noSearchItems: (query: string) => string;
    noItemsInCategory: string;
    deleteListingAria: string;
    chatSeller: string;
    modalAria: string;
    modalTitle: string;
    choosePhoto: string;
    chooseGalleryBtn: string;
    addPhotoShort: string;
    previewAlt: string;
    itemTitleLabel: string;
    itemTitlePlaceholder: string;
    priceLabel: string;
    pricePlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    categoryLabel: string;
    itemTitleRequired: string;
    priceRequired: string;
    cityRequired: string;
    listBtn: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    cropPhotoBtn: string;
    cropModalTitle: string;
    aspectFree: string;
    aspectSquare: string;
    aspectFourThree: string;
    aspectSixteenNine: string;
    rotateBtn: string;
    applyCropBtn: string;
    hdToggleLabel: string;
    hdToggleHintOn: string;
    hdToggleHintOff: string;
    hdBadge: string;
    publishBtn: string;
    tapToZoomHint: string;
    sellerLabel: string;
    noDescription: string;
    viewDetailsAria: (title: string) => string;
    zoomResetBtn: string;
    imageUnavailable: string;
    addMorePhotosBtn: string;
    photoLimitInfo: (count: number, max: number) => string;
    maxPhotosToast: (max: number) => string;
    photoRequired: string;
    removePhotoAria: string;
    sellerProfilePhotoAria: (name: string) => string;
    categories: {
      all: string;
      electronics: string;
      furniture: string;
      vehicles: string;
      other: string;
    };
  };
  groups: {
    sectionLabel: string;
    title: string;
    totalGroups: (count: number) => string;
    joinedCount: (count: number) => string;
    newGroupBtn: string;
    allGroupsTab: string;
    myGroupsTab: (count: number) => string;
    noSearchGroups: (query: string) => string;
    noJoinedGroups: string;
    membersCount: (count: string) => string;
    joinedBtn: string;
    joinBtn: string;
    modalAria: string;
    modalTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    categoryLabel: string;
    descLabel: string;
    descPlaceholder: string;
    nameRequired: string;
    descRequired: string;
    createBtn: string;
    categories: {
      community: string;
      tech: string;
      travel: string;
      food: string;
      books: string;
      sports: string;
    };
  };
  friends: {
    sectionLabel: string;
    title: string;
    peopleCount: (count: number) => string;
    addedCount: (count: number) => string;
    allTab: string;
    myFriendsTab: (count: number) => string;
    noSearchFriends: (query: string) => string;
    noAddedFriends: string;
    viewSuggestions: string;
    mutualFriends: (count: number) => string;
    isFriendBtn: string;
    addFriendBtn: string;
    addFriendAria: (name: string, added: boolean) => string;
    discoverPeopleBtn: string;
    connectedSub: (count: number) => string;
  };
  followPeople: {
    sectionLabel: string;
    title: string;
    subtitle: string;
    backBtn: string;
    availableCount: (count: number) => string;
    searchPlaceholder: string;
    followBtn: string;
    followingBtn: string;
    emptyTitle: string;
    emptySub: string;
    emptySearch: (query: string) => string;
    viewFriendsBtn: string;
    resetSearchBtn: string;
  };
  chat: {
    sectionLabel: string;
    title: string;
    addFriendsBtn: string;
    communityRoomLabel: string;
    communityRoomSub: string;
    directRoomSub: string;
    emptyRoom: (roomLabel: string) => string;
    emptyRoomHint: string;
    inputPlaceholder: string;
    inputAria: string;
    sendBtn: string;
    activeNow: string;
    seenStatus: string;
    deliveredStatus: string;
    sentStatus: string;
    viewProfileAria: (name: string) => string;
    backBtn: string;
    friendsSectionTitle: string;
    friendsSectionSub: (count: number) => string;
    youPrefix: string;
    mediaAttachmentPreview: string;
    startChatPreview: string;
    communityTopBanner: string;
    communityWelcomeBanner: string;
    audioCallAria: (name: string) => string;
    videoCallAria: (name: string) => string;
    callingUser: (name: string) => string;
    audioCallLabel: string;
    videoCallLabel: string;
    requestingMicPermission: string;
    requestingCameraMicPermission: string;
    permissionDeniedCall: string;
    retryPermissionBtn: string;
    muteBtn: string;
    unmuteBtn: string;
    speakerBtn: string;
    endCallBtn: string;
    moreOptionsAria: string;
    viewProfileOption: string;
    searchInChatOption: string;
    searchChatPlaceholder: string;
    searchMatchesCount: (count: number) => string;
    noSearchMatches: string;
    closeSearchAria: string;
    muteNotificationsOption: string;
    unmuteNotificationsOption: string;
    mutedStatusTag: string;
    mutedToast: (name: string) => string;
    unmutedToast: (name: string) => string;
    clearChatOption: string;
    clearChatConfirmTitle: string;
    clearChatConfirmSub: (name: string) => string;
    clearChatConfirmBtn: string;
    markMessagesBtn: string;
    markModeHint: string;
    markSelectedCount: (count: number) => string;
    allMarkBtn: string;
    unmarkAllBtn: string;
    deleteMarkedBtn: string;
    deleteSelectedCountBtn: (count: number) => string;
    deletedMarkedToast: (count: number) => string;
    chatClearedToast: (name: string) => string;
    viewPhotoAria: (name: string) => string;
    profilePhotoTitle: string;
    uploadPhotoBtn: string;
    editPhotoBtn: string;
    photoUpdatedToast: (name: string) => string;
    editNameAria: (name: string) => string;
    editNameModalTitle: string;
    editNameModalSub: string;
    editNamePlaceholder: string;
    saveNameBtn: string;
    nameUpdatedToast: (name: string) => string;
    blockReportOption: string;
    unblockUserOption: string;
    blockModalTitle: (name: string) => string;
    blockModalSub: string;
    blockReasonLabel: string;
    blockReasons: {
      spam: string;
      harassment: string;
      fake: string;
      other: string;
    };
    blockConfirmBtn: string;
    blockedBanner: (name: string) => string;
    unblockBtn: string;
    blockedToast: (name: string) => string;
    unblockedToast: (name: string) => string;
    mediaFilesOption: string;
    mediaFilesTitle: string;
    mediaFilesHeaderAria: string;
    photosTab: (count: number) => string;
    videosTab: (count: number) => string;
    filesTab: (count: number) => string;
    noSharedPhotos: string;
    noSharedVideos: string;
    noSharedFiles: string;
    uploadMediaBtn: string;
    attachMediaAria: string;
    downloadFileBtn: string;
    chatOnlyMediaHint: string;
    previewPhotoTitle: string;
    previewVideoTitle: string;
    previewFileTitle: string;
    captionPlaceholder: string;
    sendShareBtn: string;
    sendingBtn: string;
    cancelPreviewAria: string;
    attachMenuTitle: string;
    attachCamera: string;
    attachGallery: string;
    attachDocuments: string;
    attachContact: string;
    hdLabel: string;
    hdOnLabel: string;
    hdOffLabel: string;
    editMediaBtn: string;
    previewContactTitle: string;
    selectContactTitle: string;
    searchContactsPlaceholder: string;
    noContactsFound: string;
    contactCardLabel: string;
    viewContactProfileBtn: string;
    messageContactBtn: string;
    phoneContactsTitle: string;
    phoneContactsSubtitle: string;
    searchPhoneContactsPlaceholder: string;
    syncPhoneContactsBtn: string;
    addNumberManuallyBtn: string;
    manualContactNamePlaceholder: string;
    manualContactPhonePlaceholder: string;
    saveAndShareContactBtn: string;
    callContactBtn: string;
    saveContactBtn: string;
    savedContactBtn: string;
    contactSavedToast: (name: string) => string;
    contactsSyncedToast: (count: number) => string;
    invalidPhoneError: string;
    deviceContactsBadge: string;
    savedContactsBadge: string;
    tapToShareHint: string;
    attachMore: string;
    attachInvite: string;
    moreMenuTitle: string;
    moreMenuSub: string;
    shareLocationBtn: string;
    shareLocationDesc: string;
    createPollBtn: string;
    createPollDesc: string;
    quickStickersBtn: string;
    quickStickersDesc: string;
    locationFetchingToast: string;
    locationFallbackLabel: string;
    locationCardBadge: string;
    openMapBtn: string;
    pollModalTitle: string;
    pollQuestionPlaceholder: string;
    pollOptionPlaceholder: (num: number) => string;
    pollAddOptionBtn: string;
    pollSendBtn: string;
    pollVoteHint: string;
    pollTotalVotes: (count: number) => string;
    pollQuestionError: string;
    inviteTitle: string;
    inviteSub: string;
    sendInviteCardBtn: string;
    shareExternalInviteBtn: string;
    inviteCardBadge: string;
    inviteCardHeadline: string;
    inviteCardCopyBtn: string;
    inviteLinkCopiedToast: string;
    inviteSentToast: string;
    chatListSearchPlaceholder: string;
    noFriendThreadsFound: string;
    voiceSearchAria: string;
    voiceSearchListeningTitle: string;
    voiceSearchSub: string;
    voiceSearchFallbackHint: string;
    voiceSearchManualPlaceholder: string;
    voiceSearchApplyBtn: string;
    voiceSearchStopBtn: string;
    voiceSearchUnsupportedToast: string;
    voiceNoteHoldAria: string;
    voiceNoteRecordingLabel: string;
    voiceNotePreviewLabel: string;
    voiceNotePlayAria: string;
    voiceNotePauseAria: string;
    voiceNoteDeleteAria: string;
    voiceNotePermissionDeniedToast: string;
    voiceNoteTooShortToast: string;
    replyingToLabel: string;
    cancelReplyAria: string;
    replyYouLabel: string;
    replyMediaPhoto: string;
    replyMediaVideo: string;
    replyMediaVoice: string;
    replyMediaFile: string;
    replyMediaSticker: string;
    replyMediaGif: string;
    profileSheetSubtitle: string;
    chatThemeRowTitle: string;
    chatThemeRowSub: string;
    customPhotoThemeLabel: string;
    recycleBinRowTitle: string;
    recycleBinCountLabel: (count: number) => string;
    themeModalTitle: string;
    themeModalSub: (name: string) => string;
    themePresetsTitle: string;
    customWallpaperBtn: string;
    changeWallpaperBtn: string;
    removeWallpaperBtn: string;
    wallpaperDimLabel: string;
    themePreviewReceived: string;
    themePreviewSent: string;
    resetDefaultThemeBtn: string;
    themeUpdatedToast: (name: string) => string;
    themeResetToast: string;
    recycleBinModalTitle: string;
    recycleBinModalSub: (name: string) => string;
    recycleTabChat: (count: number) => string;
    recycleTabPhoto: (count: number) => string;
    recycleTabVideo: (count: number) => string;
    recycleEmptyChat: string;
    recycleEmptyPhoto: string;
    recycleEmptyVideo: string;
    restoreBtn: string;
    deleteForeverBtn: string;
    emptyBinBtn: string;
    restoredToast: string;
    deletedForeverToast: string;
    emptiedBinToast: string;
    deletedAtPrefix: string;
    editNameFieldLabel: string;
    aboutStatusFieldLabel: string;
    aboutStatusPlaceholder: string;
    aboutQuickPresetsLabel: string;
    aboutQuickPresets: string[];
    aboutClearBtn: string;
    aboutCardTitle: string;
    aboutEmptyHint: string;
    nameAndStatusUpdatedToast: (name: string) => string;
  };
  profile: {
    sectionLabel: string;
    coverAlt: string;
    changeCover: string;
    changeAvatarAria: string;
    bioPlaceholder: string;
    bioAria: string;
    editBioBtn: string;
    friendsCountBtn: (count: number) => string;
    dashboardTitle: string;
    privacyFriends: string;
    privacyPublic: string;
    privacyOnlyMe: string;
    totalPostsReels: string;
    totalViewsReach: string;
    reactionsComments: string;
    friendsJoinedGroups: string;
    postsTab: (count: number) => string;
    savedTab: (count: number) => string;
    alertsTab: (count: number) => string;
    settingsTab: string;
    noMyPosts: string;
    writeFirstPost: string;
    noSavedPosts: string;
    notificationsTitle: string;
    unreadCount: (count: number) => string;
    markAllRead: string;
    privacySectionTitle: string;
    privacySectionPrompt: string;
    privacyPublicBtn: string;
    privacyFriendsBtn: string;
    privacyOnlyMeBtn: string;
    languageSectionTitle: string;
    languageSectionSub: string;
    languageSearchPlaceholder: string;
    languageActiveBadge: string;
    languagesCountLabel: (count: number) => string;
    themeSectionTitle: string;
    themeColorsTitle: string;
    themeColorsSub: string;
    currentTheme: (isDark: boolean) => string;
    notifSectionTitle: string;
    notifSectionSub: string;
    notifEnabled: string;
    notifDisabled: string;
    soundSettings: {
      modeHeading: string;
      modes: {
        only_tone: string;
        only_vibrate: string;
        tone_and_vibrate: string;
        manual: string;
      };
      modeHints: {
        only_tone: string;
        only_vibrate: string;
        tone_and_vibrate: string;
        manual: string;
      };
      customHeading: string;
      customLabels: {
        messages: string;
        likes: string;
        comments: string;
        friendRequests: string;
        silentMute: string;
      };
      notifToneLabel: string;
      notifToneSub: string;
      chooseToneBtn: string;
      testFeedbackBtn: string;
      screenPressTitle: string;
      screenPressSub: string;
      screenPressToneLabel: string;
      toneModalNotifTitle: string;
      toneModalPressTitle: string;
      toneModalHint: string;
      setToneBtn: string;
      volumeLabel: string;
      volumeDownAria: string;
      volumeUpAria: string;
      vibrationNote: string;
    };
    dataSectionTitle: string;
    dataSectionPrompt: string;
    confirmResetBtn: string;
    resetBtn: string;
    aboutSection: {
      title: string;
      editBtn: string;
      emptyHint: string;
      locationLabel: string;
      qualificationLabel: string;
      collegeLabel: string;
      workLabel: string;
      hobbiesLabel: string;
      bioLabel: string;
    };
    locationPicker: {
      sectionTitle: string;
      sectionSub: string;
      searchPlaceholder: string;
      searchBtn: string;
      detectGpsBtn: string;
      detectingGps: string;
      saveLocationBtn: string;
      savedLocationToast: string;
      currentLocationLabel: string;
      quickCitiesLabel: string;
      dragPinHint: string;
      gpsErrorPermission: string;
      gpsErrorUnavailable: string;
      noResultsFound: string;
      coordinatesLabel: string;
      selectedAddressLabel: string;
    };
    lockProfile: {
      lockBtn: string;
      unlockBtn: string;
      lockedBannerTitle: string;
      lockedBannerSub: string;
      unlockedHint: string;
      previewPublicBtn: string;
      exitPreviewBtn: string;
      publicPreviewNotice: string;
      contactHiddenLabel: string;
      avatarZoomLocked: string;
      postsRestrictedBanner: string;
      storiesRestrictedNote: string;
      lockedStatusTag: string;
      unlockedStatusTag: string;
      toggleTitle: string;
      toggleSub: string;
    };
    personalDetails: {
      sectionTitle: string;
      sectionSub: string;
      editProfileBtn: string;
      modalTitle: string;
      fullNameLabel: string;
      fullNamePlaceholder: string;
      usernameLabel: string;
      usernamePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      phoneLabel: string;
      phonePlaceholder: string;
      dobLabel: string;
      genderLabel: string;
      genderOptions: {
        male: string;
        female: string;
        other: string;
        prefer_not_to_say: string;
      };
      cityLabel: string;
      cityPlaceholder: string;
      qualificationLabel: string;
      qualificationPlaceholder: string;
      collegeLabel: string;
      collegePlaceholder: string;
      workTitleLabel: string;
      workTitlePlaceholder: string;
      workCompanyLabel: string;
      workCompanyPlaceholder: string;
      hobbiesLabel: string;
      hobbiesPlaceholder: string;
      addHobbyBtn: string;
      bioLabel: string;
      nameRequired: string;
      usernameRequired: string;
      saveChangesBtn: string;
      savedToast: string;
      notSet: string;
    };
    privacySecurity: {
      sectionTitle: string;
      sectionSub: string;
      futurePostsLabel: string;
      changePasswordTitle: string;
      changePasswordSub: string;
      starterHint: string;
      oldPasswordLabel: string;
      newPasswordLabel: string;
      confirmPasswordLabel: string;
      passwordOldError: string;
      passwordLengthError: string;
      passwordMismatchError: string;
      updatePasswordBtn: string;
      passwordUpdatedToast: string;
      twoFactorTitle: string;
      twoFactorSub: string;
      twoFactorEnabledBadge: string;
      twoFactorDisabledBadge: string;
      twoFactorSetupPrompt: string;
      twoFactorCodeLabel: string;
      twoFactorCodePlaceholder: string;
      twoFactorDemoCodeNote: (code: string) => string;
      twoFactorCodeError: string;
      twoFactorVerifyBtn: string;
      twoFactorEnabledToast: string;
      twoFactorDisabledToast: string;
      sessionsTitle: string;
      sessionsSub: string;
      androidDevice: string;
      iosDevice: string;
      desktopDevice: string;
      activeNow: string;
      recentSession: (time: string) => string;
      logoutAllBtn: string;
      logoutAllConfirmTitle: string;
      logoutAllConfirmBtn: string;
      sessionsClearedToast: string;
    };
  };
  notifications: {
    sectionLabel: string;
    title: string;
    totalCount: (count: number) => string;
    unreadCount: (count: number) => string;
    markAllRead: string;
    empty: string;
    newBadge: string;
    sendWishBtn: string;
    wishSentBtn: string;
    wishSentToast: (name: string) => string;
    birthdayWishMessage: (name: string) => string;
    contentUnavailableToast: string;
    postDetailModalTitle: string;
    acceptBtn: string;
    declineBtn: string;
    acceptedLabel: string;
    declinedLabel: string;
    typeLabels: {
      post: string;
      reel: string;
      story: string;
      follow: string;
      like: string;
      comment: string;
      reaction: string;
      follower: string;
      friend_request: string;
      friend_accept: string;
      friend_decline: string;
      birthday: string;
      system: string;
    };
  };
  userProfile: {
    backToFeed: string;
    backToChat: string;
    followingStatus: string;
    notFollowingStatus: string;
    viewProfileAria: (name: string) => string;
    addFriendBtn: string;
    followBackBtn: string;
    requestSentBtn: string;
    friendsAddedBtn: string;
    messageBtn: string;
    editOwnProfileBtn: string;
    postsTab: (count: number) => string;
    photosTab: (count: number) => string;
    videosTab: (count: number) => string;
    friendsTab: (count: number) => string;
    noPosts: (name: string) => string;
    noPhotos: (name: string) => string;
    noVideos: (name: string) => string;
    noFriends: string;
    mutualFriends: (count: number) => string;
    coverAlt: (name: string) => string;
  };
  emojiGifPicker: {
    triggerAria: string;
    studioTitle: string;
    emojisTab: string;
    gifsTab: string;
    stickersTab: string;
    insertMode: string;
    stickerMode: string;
    searchEmojisPlaceholder: string;
    noEmojisFound: string;
    searchGifsPlaceholder: string;
    noGifsFound: string;
    searchStickersPlaceholder: string;
    noStickersFound: string;
    removeAttachment: string;
    emojiCategories: {
      all: string;
      smileys_love: string;
      reactions_hands: string;
      desi_festival: string;
      animals_nature: string;
      food_party: string;
    };
    gifCategories: {
      all: string;
      funny: string;
      love: string;
      desi: string;
      hype: string;
      moods: string;
    };
    stickerCategories: {
      all: string;
      desi: string;
      greetings: string;
      emotions: string;
      celebration: string;
    };
  };
  shareSheet: {
    title: string;
    videoTitle: string;
    marketTitle: string;
    marketBadge: string;
    sendToFriendsHeading: string;
    moreFriends: string;
    allFriendsTitle: string;
    backBtn: string;
    searchFriendsPlaceholder: string;
    noFriendsFound: string;
    friendBadge: string;
    selectedCount: (count: number) => string;
    optionalMessagePlaceholder: string;
    sendBtn: string;
    sendToCountBtn: (count: number) => string;
    shareAppsHeading: string;
    whatsapp: string;
    facebook: string;
    instagram: string;
    copyLink: string;
    copied: string;
    moreApps: string;
    sentSuccessToast: (count: number) => string;
    linkCopiedToast: string;
    appOpenedToast: (appName: string) => string;
    instagramCopiedToast: string;
    shareFallbackToast: string;
    videoFallbackCaption: string;
    postFallbackCaption: string;
    videoBadge: string;
    photoBadge: string;
  };
}

import { buildAllLanguageTranslations } from './languageVariants';

export const baseHiDictionary: TranslationDictionary = {
    common: {
      brandName: 'Social India',
      brandShort: 'S INDIA',
      close: 'बंद करें',
      cancel: 'रद्द करें',
      save: 'सेव करें',
      done: 'हो गया',
      delete: 'हटाएं',
      cancelShort: 'रद्द',
      edit: 'एडिट',
      send: 'भेजें',
      seeAll: 'सभी देखें',
      justNow: 'अभी',
      founderAdmin: 'संस्थापक एडमिन',
      verifiedAccount: 'सत्यापित खाता',
      gallery: 'गैलरी',
      camera: 'कैमरा',
      photoTooLarge: 'फ़ोटो 15 MB से कम होनी चाहिए।',
      photoOnly: 'कृपया केवल फ़ोटो चुनें।',
      photoReadError: 'फ़ोटो पढ़ी नहीं जा सकी।',
    },
    nav: {
      mainLabel: 'मुख्य नेविगेशन',
      mobileLabel: 'मोबाइल नेविगेशन',
      home: 'होम',
      reels: 'वीडियो',
      market: 'मार्केट',
      chat: 'चैट',
      profile: 'प्रोफ़ाइल',
      search: 'खोजें',
      closeSearch: 'खोज बंद करें',
      searchPlaceholder: 'पोस्ट, ग्रुप्स, सामान या यूज़र्स खोजें...',
      createNew: 'नया बनाएँ',
      menuSettings: 'मेन्यू और सेटिंग्स',
      refresh: 'रिफ्रेश करें',
      notificationsBell: 'नोटिफिकेशन्स और अलर्ट्स',
    },
    subNav: {
      publicFeed: 'पब्लिक फ़ीड',
      groupsCount: (count) => `ग्रुप्स (${count})`,
      friendsCount: (count) => `दोस्त (${count})`,
    },
    sidebar: {
      postsCount: (count) => `${count} पोस्ट्स`,
      savedCount: (count) => `${count} सेव किए गए`,
      saved: 'सेव किए गए',
      settings: 'सेटिंग्स',
      suggestedFriends: 'सुझाए गए दोस्त',
      mutualFriends: (count) => `${count} आपसी दोस्त`,
      communityGroups: 'कम्युनिटी ग्रुप्स',
      membersCount: (count) => `${count} सदस्य`,
    },
    login: {
      tagline: 'भारत का अपना स्वतंत्र सोशल मीडिया नेटवर्क',
      subtitle:
        'लाइव वीडियो प्रसारण, बहु-इमोजी रिएक्शन्स, भारतीय समुदाय ग्रुप्स, रील्स, मार्केटप्लेस और लाइव चैट — सब एक ही मंच पर।',
      coverAlt: 'समुदाय दृश्य',
      featureLive: 'लाइव वीडियो',
      featureGroups: 'ग्रुप्स',
      featureReels: 'रील्स',
      featureMarket: 'मार्केटप्लेस',
      joinHeading: 'सदस्य बनें',
      joinSub: 'अपना नाम और ईमेल या मोबाइल नंबर दर्ज करके तुरंत शुरुआत करें।',
      nameLabel: 'पूरा नाम',
      namePlaceholder: 'आपका पूरा नाम लिखें',
      contactLabel: 'ईमेल या मोबाइल नंबर',
      contactPlaceholder: 'ईमेल या मोबाइल नंबर लिखें',
      nameRequired: 'कृपया अपना पूरा नाम दर्ज करें।',
      contactRequired: 'कृपया ईमेल या मोबाइल नंबर दर्ज करें।',
      submitBtn: 'लॉगिन या अकाउंट बनाएं',
      orDivider: 'या',
      demoBtn: 'डेमो एडमिन लॉगिन',
      switchToLight: 'लाइट मोड चालू करें',
      switchToDark: 'डार्क मोड चालू करें',
      defaultBio: 'स्वतंत्र भारतीय सोशल मीडिया नेटवर्क का सदस्य।',
      adminBio: 'भारतीय समुदाय नेटवर्क के संस्थापक और एडमिन।',
    },
    createMenu: {
      dialogLabel: 'नया बनाएँ मेन्यू',
      title: 'नया बनाएँ',
      subtitle: 'चुनें कि आप आज कम्युनिटी के साथ क्या शेयर करना चाहते हैं',
      createPostTitle: 'नया पोस्ट लिखें',
      createPostSub: 'पोस्ट कंपोज़र खोलें और अपने विचार साझा करें',
      openCameraTitle: 'कैमरा खोलें',
      openCameraSub: 'इन-ऐप लाइव कैमरा से सीधे फ़ोटो खींचें',
      uploadStudioTitle: 'फ़ोटो अपलोड व क्रॉप स्टूडियो',
      uploadStudioSub: 'गैलरी से फ़ोटो चुनें और क्रॉप, रोटेट व फ़िल्टर करें',
      addStoryTitle: 'स्टोरी जोड़ें',
      addStorySub: 'फ़ोटो चुनकर कैप्शन के साथ स्टोरी बार में लगाएँ',
      createReelTitle: 'रील बनाएँ',
      createReelSub: 'शॉर्ट वीडियो चुनें और रील्स टैब में चलाएँ',
      goLiveTitle: 'लाइव जाएं',
      goLiveSub: 'लाइव वीडियो प्रसारण प्रीव्यू शुरू करें',
    },
    appMenu: {
      dialogLabel: 'मेन्यू और सेटिंग्स',
      title: 'मेन्यू',
      seeProfile: 'अपनी प्रोफ़ाइल देखें',
      dashboardTitle: 'प्रोफ़ेशनल डैशबोर्ड',
      dashboardMeta: (posts, views) => `${posts} पोस्ट्स · ${views} व्यूज़`,
      savedTitle: 'सेव किए गए पोस्ट',
      savedMeta: (count) => `${count} सेव किए गए`,
      groupsTitle: 'ग्रुप्स',
      groupsMeta: (count) => `${count} कम्युनिटी ग्रुप्स`,
      marketTitle: 'मार्केटप्लेस',
      marketMeta: (count) => `${count} सामान लिस्टेड`,
      languageTitle: 'भाषा',
      languageSub: 'हिन्दी या अंग्रेज़ी चुनें',
      hindiLabel: 'हिन्दी',
      englishLabel: 'English',
      darkModeTitle: 'डार्क मोड',
      darkModeOn: 'चालू है — लाइट मोड के लिए दबाएँ',
      darkModeOff: 'बंद है — डार्क मोड के लिए दबाएँ',
      on: 'चालू',
      off: 'बंद',
      privacySettingsTitle: 'प्राइवेसी और सेटिंग्स',
      privacySettingsSub: 'पोस्ट प्राइवेसी, अलर्ट्स और डेटा रीसेट',
      logout: 'लॉग आउट',
    },
    stories: {
      sectionLabel: 'स्टोरीज़',
      createStory: 'स्टोरी बनाएँ',
      addStoryTitle: 'नई स्टोरी जोड़ें',
      previewAlt: 'स्टोरी प्रीव्यू',
      captionLabel: 'स्टोरी कैप्शन',
      captionPlaceholder: 'आज का खास पल लिखें...',
      captionRequired: 'कृपया स्टोरी के लिए एक छोटा कैप्शन लिखें।',
      shareStoryBtn: 'स्टोरी साझा करें',
      storyOf: (name) => `${name} की स्टोरी`,
      closeStory: 'स्टोरी बंद करें',
      prevStory: 'पिछली स्टोरी',
      nextStory: 'अगली स्टोरी',
      replyPlaceholder: (name) => `${name} को उत्तर लिखें...`,
      replyAria: 'स्टोरी का उत्तर लिखें',
      replySentToast: (name) => `${name} को उत्तर भेजा गया।`,
      replyPrefix: 'स्टोरी उत्तर:',
    },
    composer: {
      sectionLabel: 'नया पोस्ट लिखें',
      placeholder: 'आपके मन में क्या है?',
      ariaLabel: 'पोस्ट लिखें',
      previewAlt: 'अपलोड की गई फ़ोटो प्रीव्यू',
      cropEditBtn: 'क्रॉप और एडिट',
      removeMedia: 'मीडिया हटाएं',
      camera: 'कैमरा',
      photo: 'फ़ोटो',
      video: 'वीडियो',
      live: 'लाइव',
      postBtn: 'पोस्ट करें',
      videoOnly: 'कृपया केवल MP4, MOV या WEBM वीडियो चुनें।',
      videoTooLarge: 'वीडियो का आकार 1 GB से कम होना चाहिए।',
      unsupportedFormat: 'यह फ़ाइल फ़ॉर्मेट समर्थित नहीं है। कृपया JPG, JPEG, PNG, MP4 या MOV चुनें।',
      uploadingStatus: (percent) => `मीडिया अपलोड हो रहा है... ${percent}%`,
      uploadSuccess: 'मीडिया सफलतापूर्वक अपलोड और पोस्ट किया गया।',
      uploadError: 'मीडिया अपलोड नहीं हो सका। कृपया पुनः प्रयास करें।',
    },
    postCard: {
      pinnedBanner: 'पिन किया गया पोस्ट',
      savedBadge: 'सेव किया गया',
      optionsAria: 'पोस्ट विकल्प',
      editCancel: 'रद्द करें',
      editSave: 'सेव करें',
      editedTag: 'संपादित',
      viewFullPhoto: (name) => `${name} की फ़ोटो बड़ी करके देखें`,
      sharedPhotoAlt: (name) => `${name} द्वारा साझा की गई फ़ोटो`,
      reactionsCount: (count) => `${count} रिएक्शन्स`,
      commentsCount: (count) => `${count} टिप्पणियाँ`,
      chooseReaction: 'रिएक्शन चुनें',
      like: 'पसंद',
      moreReactions: 'अन्य रिएक्शन चुनें',
      comment: 'टिप्पणी',
      share: 'शेयर',
      copied: 'कॉपी हुआ',
      commentPlaceholder: 'अपनी टिप्पणी लिखें...',
      commentAria: 'टिप्पणी लिखें',
      menuTitle: 'पोस्ट विकल्प',
      savePost: 'पोस्ट सेव करें',
      removeSavedPost: 'सेव किए गए पोस्ट से हटाएं',
      pinPost: 'फ़ीड में सबसे ऊपर पिन करें',
      unpinPost: 'पिन हटाएं',
      copyTextLink: 'टेक्स्ट और लिंक कॉपी करें',
      editPost: 'कैप्शन संपादित करें',
      deletePost: 'पोस्ट हटाएं',
      deleteConfirm: 'क्या आप यह पोस्ट हटाना चाहते हैं?',
      muteVideoAria: 'वीडियो आवाज़ बंद करें',
      unmuteVideoAria: 'वीडियो आवाज़ चालू करें',
      commentsModalTitle: (count) => `टिप्पणियाँ (${count})`,
      noCommentsYet: 'अभी कोई टिप्पणी नहीं है। पहली टिप्पणी लिखें!',
      videoUnavailable: 'वीडियो लोड नहीं हो सका।',
      videoRetryBtn: 'दोबारा प्रयास करें',
      videoLoading: 'वीडियो लोड हो रहा है...',
      reactionsModalTitle: 'रिएक्शन्स',
      allReactionsTab: 'सभी',
      noReactionsYet: 'अभी कोई रिएक्शन नहीं है। सबसे पहले रिएक्ट करें!',
      addFriend: 'फ़ॉलो',
      friendAdded: 'फ़ॉलोइंग',
      youLabel: 'आप',
      viewReactionsAria: (count) => `${count} रिएक्शन्स देखें`,
    },
    reactions: {
      like: 'पसंद',
      love: 'प्यार',
      care: 'केयर',
      haha: 'हँसी',
      wow: 'वाह',
      sad: 'उदास',
      angry: 'गुस्सा',
      fire: 'फायर',
      clap: 'ताली',
      namaste: 'नमस्ते',
    },
    feed: {
      noSearchPosts: (query) => `"${query}" के लिए कोई पोस्ट नहीं मिला।`,
      noPosts: 'अभी फ़ीड में कोई पोस्ट नहीं है। ऊपर अपना पहला पोस्ट लिखें!',
      resetSearch: 'खोज रीसेट करें',
      liveSummaryPrefix: '🔴 लाइव प्रसारण:',
      liveDurationSuffix: 'लाइव',
      postPublishedNotif: 'आपका नया पोस्ट प्रकाशित हो गया।',
      friendAddedNotif: (name) => `${name} अब आपके दोस्त हैं।`,
      friendRequestSentNotif: (name) => `${name} को फ्रेंड रिक्वेस्ट भेजी गई।`,
      newCommentNotif: (name) => `${name} के पोस्ट पर आपकी नई टिप्पणी।`,
      reelPublishedNotif: 'आपकी नई रील प्रकाशित हो गई।',
      marketListedNotif: (title) => `मार्केटप्लेस लिस्टिंग "${title}" जोड़ी गई।`,
      groupJoinedNotif: (name) => `आप "${name}" ग्रुप से जुड़ गए हैं।`,
      groupCreatedNotif: (name) => `नया कम्युनिटी ग्रुप "${name}" बनाया गया।`,
      storyAddedNotif: 'आपकी नई स्टोरी जोड़ दी गई है।',
      liveEndedNotif: 'आपका लाइव वीडियो पोस्ट के रूप में साझा किया गया।',
      sellerChatMessage: (title, price) =>
        `नमस्ते! मुझे आपकी लिस्टिंग "${title}" (${price}) में रुचि है। क्या यह उपलब्ध है?`,
    },
    cameraModal: {
      photoDialogLabel: 'इन-ऐप लाइव कैमरा',
      liveDialogLabel: 'लाइव प्रसारण',
      bgAlt: 'कैमरा स्टूडियो पृष्ठभूमि',
      unavailableError: 'इस डिवाइस पर कैमरा उपलब्ध नहीं है। आप नीचे गैलरी से फ़ोटो या वीडियो चुन सकते हैं।',
      permissionError: 'कैमरा अनुमति अस्वीकार की गई। कृपया ब्राउज़र/डिवाइस सेटिंग्स से कैमरा अनुमति दें।',
      galleryLoadError: 'फ़ाइल लोड नहीं हो सकी। कृपया दूसरी फ़ोटो या वीडियो चुनें।',
      cameraTemporarilyOff: 'कैमरा अस्थायी रूप से बंद है',
      startingCamera: 'कैमरा शुरू हो रहा है...',
      retryingCamera: 'कैमरा अनुमति जांची जा रही है...',
      enableRetryBtn: 'कैमरा अनुमति दें / पुनः प्रयास करें',
      demoModeBadge: '',
      demoCaptureHint: '',
      inAppCameraTitle: 'लाइव कैमरा',
      backLabel: 'बैक',
      frontLabel: 'फ़्रंट',
      flipAria: 'कैमरा बदलें',
      flipBtn: 'पलटें',
      closeAria: 'कैमरा बंद करें',
      chooseGallery: 'गैलरी से चुनें',
      loadingGallery: 'लोड हो रहा है...',
      captureAria: 'फ़ोटो खींचें',
      startRecordAria: 'वीडियो रिकॉर्डिंग शुरू करें',
      stopRecordAria: 'वीडियो रिकॉर्डिंग रोकें',
      photoModeBtn: 'फ़ोटो',
      videoModeBtn: 'वीडियो',
      openNativeCamera: '',
      selfieBtn: 'सेल्फ़ी',
      backBtn: 'बैक',
      captureHint: 'फ़ोटो खींचें, वीडियो रिकॉर्ड करें या गैलरी से चुनें',
      liveTitleDefault: 'कम्युनिटी के साथ लाइव चर्चा',
      liveTitlePlaceholder: 'अपने लाइव वीडियो का शीर्षक लिखें...',
      liveTitleLabel: 'लाइव शीर्षक',
      micLabel: 'माइक',
      micMuted: 'म्यूट है',
      muteMicAria: 'माइक म्यूट करें',
      unmuteMicAria: 'माइक चालू करें',
      camLabel: 'कैमरा',
      camOff: 'कैमरा बंद',
      turnOnCamAria: 'कैमरा चालू करें',
      turnOffCamAria: 'कैमरा बंद करें',
      endAndPostLive: 'लाइव समाप्त करें व पोस्ट करें',
      snapshotLabel: (name) => `${name} · कैमरा स्नैपशॉट`,
      liveEndedTag: 'लाइव',
      permissionDeniedTitle: 'कैमरा अनुमति आवश्यक है',
      permissionDeniedDesc: 'फ़ोटो खींचने या वीडियो रिकॉर्ड करने के लिए कैमरा अनुमति चालू करें, या गैलरी से फ़ाइल चुनें।',
      insecureContextError: 'कैमरा चलाने के लिए सुरक्षित HTTPS कनेक्शन आवश्यक है।',
      hardwareBusyError: 'कैमरा किसी अन्य ऐप या टैब में उपयोग हो रहा है। उसे बंद करके पुनः प्रयास करें।',
      noCameraError: 'इस डिवाइस में कोई सक्रिय कैमरा नहीं मिला। आप गैलरी से फ़ोटो या वीडियो चुन सकते हैं।',
      initFailedError: 'कैमरा शुरू नहीं हो सका। कृपया पुनः प्रयास करें।',
      switchUnavailableError: 'इस डिवाइस पर दूसरा कैमरा (फ़्रंट/बैक) उपलब्ध नहीं है।',
      micDeniedNotice: 'माइक्रोफ़ोन अनुमति नहीं मिली — वीडियो बिना आवाज़ रिकॉर्ड होगा।',
      allowMicBtn: 'माइक चालू करें',
      tapToStartBtn: 'कैमरा प्रीव्यू शुरू करने के लिए दबाएँ',
      captureFailedError: 'कैमरा से फ़ोटो कैप्चर नहीं हो सकी। कृपया पुनः प्रयास करें।',
      recordFailedError: 'वीडियो रिकॉर्डिंग विफल रही। कृपया पुनः प्रयास करें।',
      unsupportedFormatError: 'यह फ़ाइल फ़ॉर्मेट समर्थित नहीं है। कृपया JPG, JPEG, PNG, MP4 या MOV चुनें।',
      fileTooLargeError: 'फ़ाइल का आकार अनुमत सीमा से अधिक है।',
      retakeBtn: 'दोबारा लें',
      uploadBtn: 'अपलोड करें',
      uploadingProgress: (percent) => `अपलोड हो रहा है... ${percent}%`,
      uploadFailedError: 'अपलोड विफल रहा। कृपया इंटरनेट जाँचकर पुनः प्रयास करें।',
      uploadSuccessMsg: 'मीडिया सफलतापूर्वक अपलोड हो गया।',
      previewCaptionPlaceholder: 'कैप्शन लिखें (वैकल्पिक)...',
      photoPreviewTitle: 'फ़ोटो प्रीव्यू',
      videoPreviewTitle: 'वीडियो प्रीव्यू',
      qualityMaxBtn: 'अधिकतम',
      quality1080Btn: 'उच्च एचडी',
      quality720Btn: 'सामान्य एचडी',
      qualityCycleAria: 'कैमरा गुणवत्ता बदलें',
      torchOnAria: 'फ़्लैश बंद करें',
      torchOffAria: 'फ़्लैश चालू करें',
      gridOnAria: 'ग्रिड लाइनें हटाएँ',
      gridOffAria: 'ग्रिड लाइनें दिखाएँ',
      timerCycleAria: 'सेल्फ़ टाइमर बदलें',
      timerOffLabel: 'बंद',
      timerSecondsLabel: (seconds) => `${seconds} से.`,
      exposureAria: 'एक्सपोज़र स्तर बदलें',
      exposureLabel: 'रोशनी स्तर',
      zoomLabel: 'ज़ूम',
      editPhotoBtn: 'एडिट करें',
      focusLockedLabel: 'फ़ोकस सेट',
      compressedSizeLabel: (mb) => `कम्प्रेस्ड आकार: ${mb} MB`,
      videoSizeLabel: (mb) => `फ़ाइल आकार: ${mb} MB`,
      emptyFileError: 'मीडिया फ़ाइल खाली है। कृपया दोबारा रिकॉर्ड करें या दूसरी फ़ाइल चुनें।',
    },
    photoStudio: {
      dialogLabel: 'फोटो क्रॉप और एडिट स्टूडियो',
      title: 'फोटो स्टूडियो',
      loading: 'फ़ोटो लोड हो रही है...',
      zoom: 'ज़ूम',
      brightness: 'रोशनी',
      rotate90: '90° घुमाएँ',
      flip: 'फ़्लिप',
      reset: 'रीसेट',
      aspects: {
        original: 'मूल आकार',
        square: 'वर्ग 1:1',
        ratio43: '4:3',
        ratio169: '16:9',
      },
      filters: {
        normal: 'सामान्य',
        bright: 'चमकदार',
        bw: 'ब्लैक एंड व्हाइट',
        warm: 'गर्म रंग',
        vintage: 'विंटेज',
      },
    },
    lightbox: {
      photoOf: (name) => `${name} की फ़ोटो`,
      closePhoto: 'फ़ोटो बंद करें',
    },
    reels: {
      sectionLabel: 'वीडियो और वॉच',
      title: 'वीडियो और वॉच',
      availableCount: (count) => `${count} वीडियो उपलब्ध`,
      addBtn: 'वीडियो अपलोड करें',
      uploadShortBtn: 'अपलोड',
      recordCameraBtn: 'कैमरा से रिकॉर्ड करें',
      recordShortBtn: 'रिकॉर्ड',
      uploadFirstBtn: 'पहला वीडियो अपलोड करें',
      forYouTab: 'आपके लिए',
      followingTab: 'फ़ॉलोइंग',
      followingEmptyTitle: 'दोस्तों को फ़ॉलो करें ताकि उनके वीडियो यहाँ दिख सकें',
      followingEmptyHint: 'जब आपके दोस्त कोई वीडियो अपलोड करेंगे, तो वह यहाँ दिखाई देगा।',
      switchToForYouBtn: 'सभी वीडियो देखें',
      noSearchReels: (query) => `"${query}" के लिए कोई वीडियो नहीं मिला।`,
      noReels: 'अभी कोई वीडियो अपलोड नहीं किया गया है। अपना पहला वीडियो साझा करें!',
      noReelsHint: 'होम फ़ीड, कैमरा या यहाँ से अपलोड किया गया हर वीडियो तुरंत यहाँ दिखेगा।',
      reelAlt: (name, caption) => `${name} का वीडियो: ${caption}`,
      deleteReelAria: 'वीडियो हटाएं',
      shareReelAria: 'वीडियो शेयर करें',
      copied: 'कॉपी',
      share: 'शेयर',
      modalTitle: 'नया वीडियो अपलोड करें',
      chooseMedia: 'गैलरी से वीडियो चुनें',
      emptyPreviewPlaceholder: 'प्रीव्यू देखने के लिए नीचे से वीडियो चुनें या कैमरे से रिकॉर्ड करें',
      previewAlt: 'वीडियो प्रीव्यू',
      captionLabel: 'वीडियो विवरण',
      captionPlaceholder: 'इस वीडियो के बारे में कुछ लिखें...',
      captionRequired: 'कृपया वीडियो के लिए विवरण लिखें।',
      videoRequired: 'कृपया अपलोड करने के लिए एक वीडियो फ़ाइल चुनें।',
      mediaTypeError: 'कृपया केवल वीडियो फ़ाइल चुनें।',
      mediaSizeError: 'वीडियो फ़ाइल का आकार 1 GB से कम होना चाहिए।',
      postBtn: 'वीडियो पोस्ट करें',
    },
    market: {
      sectionLabel: 'मार्केटप्लेस',
      title: 'मार्केटप्लेस',
      availableCount: (count) => `${count} सामान उपलब्ध`,
      sellBtn: 'सामान बेचें',
      noSearchItems: (query) => `"${query}" के लिए कोई सामान नहीं मिला।`,
      noItemsInCategory: 'इस श्रेणी में अभी कोई सामान उपलब्ध नहीं है।',
      deleteListingAria: 'लिस्टिंग हटाएं',
      chatSeller: 'विक्रेता से चैट करें',
      modalAria: 'नया सामान बेचें',
      modalTitle: 'नया सामान लिस्ट करें',
      choosePhoto: 'फ़ोटो चुनें',
      chooseGalleryBtn: 'गैलरी से फ़ोटो अपलोड करें (अधिकतम 5)',
      addPhotoShort: '+ फ़ोटो जोड़ें',
      previewAlt: 'सामान प्रीव्यू',
      itemTitleLabel: 'सामान का नाम',
      itemTitlePlaceholder: 'जैसे: लैपटॉप, साइकिल, सोफ़ा...',
      priceLabel: 'कीमत (₹)',
      pricePlaceholder: '5000',
      cityLabel: 'शहर',
      cityPlaceholder: 'लखनऊ',
      categoryLabel: 'श्रेणी',
      itemTitleRequired: 'कृपया सामान का नाम लिखें।',
      priceRequired: 'कृपया सही कीमत दर्ज करें।',
      cityRequired: 'कृपया अपना शहर लिखें।',
      listBtn: 'लिस्ट करें',
      descriptionLabel: 'उत्पाद विवरण / कैप्शन',
      descriptionPlaceholder: 'उत्पाद का कैप्शन और विवरण लिखें...',
      cropPhotoBtn: 'क्रॉप और रोटेट',
      cropModalTitle: 'फ़ोटो क्रॉप और रोटेट करें',
      aspectFree: 'फ़्री',
      aspectSquare: '1:1',
      aspectFourThree: '4:3',
      aspectSixteenNine: '16:9',
      rotateBtn: '90° घुमाएँ',
      applyCropBtn: 'क्रॉप लागू करें',
      hdToggleLabel: 'HD क्वालिटी',
      hdToggleHintOn: 'क्रिस्टल-क्लियर हाई रेज़ॉल्यूशन फ़ोटो अपलोड होगी',
      hdToggleHintOff: 'स्टैंडर्ड कॉम्पैक्ट फ़ोटो अपलोड होगी',
      hdBadge: 'HD',
      publishBtn: 'मार्केटप्लेस पर पोस्ट करें',
      tapToZoomHint: 'फुल-स्क्रीन ज़ूम करने के लिए फ़ोटो पर टैप करें',
      sellerLabel: 'विक्रेता',
      noDescription: 'विक्रेता द्वारा कोई अतिरिक्त विवरण नहीं जोड़ा गया है।',
      viewDetailsAria: (title) => `${title} की फ़ोटो और विवरण देखें`,
      zoomResetBtn: 'रीसेट',
      imageUnavailable: 'फ़ोटो लोड नहीं हो सकी',
      addMorePhotosBtn: 'और फ़ोटो जोड़ें',
      photoLimitInfo: (count, max) => `${count}/${max} फ़ोटो`,
      maxPhotosToast: (max) => `अधिकतम ${max} फ़ोटो ही जोड़ी जा सकती हैं।`,
      photoRequired: 'कृपया कम से कम 1 फ़ोटो चुनें।',
      removePhotoAria: 'फ़ोटो हटाएं',
      sellerProfilePhotoAria: (name) => `${name} की प्रोफ़ाइल फ़ोटो देखें`,
      categories: {
        all: 'सभी',
        electronics: 'इलेक्ट्रॉनिक्स',
        furniture: 'फ़र्नीचर',
        vehicles: 'वाहन',
        other: 'अन्य',
      },
    },
    groups: {
      sectionLabel: 'समुदाय ग्रुप्स',
      title: 'भारतीय समुदाय ग्रुप्स',
      totalGroups: (count) => `${count} कुल ग्रुप्स`,
      joinedCount: (count) => `${count} जुड़े हुए`,
      newGroupBtn: 'नया ग्रुप',
      allGroupsTab: 'सभी ग्रुप्स',
      myGroupsTab: (count) => `मेरे ग्रुप्स (${count})`,
      noSearchGroups: (query) => `"${query}" के लिए कोई ग्रुप नहीं मिला।`,
      noJoinedGroups: 'आप अभी किसी ग्रुप से नहीं जुड़े हैं।',
      membersCount: (count) => `${count} सदस्य`,
      joinedBtn: 'जुड़े हुए',
      joinBtn: 'ज्वाइन करें',
      modalAria: 'नया ग्रुप बनाएं',
      modalTitle: 'नया समुदाय ग्रुप बनाएं',
      nameLabel: 'ग्रुप का नाम',
      namePlaceholder: 'जैसे: मुंबई फ़ोटोग्राफ़ी क्लब',
      categoryLabel: 'विषय या श्रेणी',
      descLabel: 'विवरण',
      descPlaceholder: 'इस ग्रुप के उद्देश्य के बारे में लिखें...',
      nameRequired: 'कृपया ग्रुप का नाम लिखें।',
      descRequired: 'कृपया ग्रुप का छोटा विवरण लिखें।',
      createBtn: 'ग्रुप बनाएं',
      categories: {
        community: 'समुदाय',
        tech: 'तकनीक',
        travel: 'यात्रा',
        food: 'खान-पान',
        books: 'किताबें',
        sports: 'खेल',
      },
    },
    friends: {
      sectionLabel: 'सुझाए गए दोस्त',
      title: 'दोस्त',
      peopleCount: (count) => `${count} लोग`,
      addedCount: (count) => `${count} जोड़े गए`,
      allTab: 'सभी सुझाव',
      myFriendsTab: (count) => `फ़ॉलोइंग (${count})`,
      noSearchFriends: (query) => `"${query}" के लिए कोई यूज़र नहीं मिला।`,
      noAddedFriends: 'अभी तक आपने किसी को फ़ॉलो नहीं किया है।',
      viewSuggestions: 'सुझाव देखें',
      mutualFriends: (count) => `${count} आपसी कनेक्शन`,
      isFriendBtn: 'फ़ॉलोइंग',
      addFriendBtn: 'फ़ॉलो',
      addFriendAria: (name, added) => (added ? `${name} फ़ॉलोइंग` : `${name} को फ़ॉलो करें`),
      discoverPeopleBtn: '+ लोगों को फ़ॉलो करें',
      connectedSub: (count) => `${count} जुड़े हुए लोग`,
    },
    followPeople: {
      sectionLabel: 'लोगों को फ़ॉलो करें',
      title: 'लोगों को फ़ॉलो करें',
      subtitle: 'वे लोग जिन्हें आपने अभी तक फ़ॉलो नहीं किया है',
      backBtn: 'वापस',
      availableCount: (count) => `${count} सुझाव`,
      searchPlaceholder: 'नाम या शहर खोजें...',
      followBtn: '+ फ़ॉलो',
      followingBtn: 'फ़ॉलोइंग',
      emptyTitle: 'आप अभी सभी सुझाए गए लोगों को फ़ॉलो कर रहे हैं!',
      emptySub: 'आपके सभी कनेक्शन और फ़ॉलो किए गए लोग दोस्त टैब में दिखाई देंगे।',
      emptySearch: (query) => `"${query}" से मेल खाने वाला कोई नया यूज़र नहीं मिला।`,
      viewFriendsBtn: 'मेरे दोस्त देखें',
      resetSearchBtn: 'खोज साफ़ करें',
    },
    chat: {
      sectionLabel: 'चैट',
      title: 'चैट',
      addFriendsBtn: 'फ़ॉलो करें',
      communityRoomLabel: 'कम्युनिटी चैट',
      communityRoomSub: 'सभी सदस्य',
      directRoomSub: 'सीधी बातचीत',
      emptyRoom: (roomLabel) => `${roomLabel} में अभी कोई संदेश नहीं है।`,
      emptyRoomHint: 'नीचे संदेश लिखकर बातचीत की शुरुआत करें।',
      inputPlaceholder: 'संदेश लिखें...',
      inputAria: 'संदेश लिखें',
      sendBtn: 'भेजें',
      activeNow: 'अभी सक्रिय',
      seenStatus: 'देखा गया',
      deliveredStatus: 'पहुँच गया',
      sentStatus: 'भेजा गया',
      viewProfileAria: (name) => `${name} की प्रोफ़ाइल खोलें`,
      backBtn: 'वापस',
      friendsSectionTitle: 'दोस्त और सीधी बातचीत',
      friendsSectionSub: (count) => `${count} चैट`,
      youPrefix: 'आप: ',
      mediaAttachmentPreview: 'मीडिया भेजा गया',
      startChatPreview: 'बातचीत शुरू करने के लिए टैप करें',
      communityTopBanner: 'Welcome to Social India Community',
      communityWelcomeBanner:
        'Social India कम्युनिटी चैट में आपका स्वागत है! सभी सदस्यों के साथ सम्मानपूर्वक बातचीत शुरू करें।',
      audioCallAria: (name) => `${name} को ऑडियो कॉल करें`,
      videoCallAria: (name) => `${name} को वीडियो कॉल करें`,
      callingUser: (name) => `${name} को कॉल किया जा रहा है...`,
      audioCallLabel: 'ऑडियो कॉल',
      videoCallLabel: 'वीडियो कॉल',
      requestingMicPermission: 'माइक्रोफ़ोन की अनुमति ली जा रही है...',
      requestingCameraMicPermission: 'कैमरा और माइक्रोफ़ोन की अनुमति ली जा रही है...',
      permissionDeniedCall:
        'कॉल के लिए माइक्रोफ़ोन/कैमरा की अनुमति अस्वीकार की गई। कृपया ब्राउज़र/डिवाइस सेटिंग्स से अनुमति दें।',
      retryPermissionBtn: 'अनुमति दें',
      muteBtn: 'म्यूट',
      unmuteBtn: 'अनम्यूट',
      speakerBtn: 'स्पीकर',
      endCallBtn: 'कॉल काटें',
      moreOptionsAria: 'चैट विकल्प',
      viewProfileOption: 'प्रोफ़ाइल देखें',
      searchInChatOption: 'चैट में खोजें',
      searchChatPlaceholder: 'इस चैट में संदेश खोजें...',
      searchMatchesCount: (count) => `${count} परिणाम मिले`,
      noSearchMatches: 'इस खोज से मिलता कोई संदेश नहीं मिला।',
      closeSearchAria: 'खोज बंद करें',
      muteNotificationsOption: 'सूचनाएं म्यूट करें',
      unmuteNotificationsOption: 'सूचनाएं चालू करें',
      mutedStatusTag: 'म्यूट',
      mutedToast: (name) => `${name} की चैट सूचनाएं म्यूट कर दी गई हैं।`,
      unmutedToast: (name) => `${name} की चैट सूचनाएं चालू कर दी गई हैं।`,
      clearChatOption: 'चैट साफ़ करें',
      clearChatConfirmTitle: 'चैट साफ़ करें या मार्क करें',
      clearChatConfirmSub: (name) =>
        `${name} के साथ पूरी चैट एक साथ साफ़ करें या हटाने के लिए संदेशों को मार्क करें।`,
      clearChatConfirmBtn: 'चैट साफ़ करें',
      markMessagesBtn: 'मार्क',
      markModeHint: 'संदेश चुनने के लिए दबाकर रखें या टैप करें',
      markSelectedCount: (count) => `${count} चयनित`,
      allMarkBtn: 'सभी मार्क',
      unmarkAllBtn: 'सभी अनमार्क',
      deleteMarkedBtn: 'हटाएं',
      deleteSelectedCountBtn: (count) => `चयनित हटाएं (${count})`,
      deletedMarkedToast: (count) => `${count} मार्क किए गए संदेश हटा दिए गए।`,
      chatClearedToast: (name) => `${name} के साथ चैट साफ़ कर दी गई।`,
      viewPhotoAria: (name) => `${name} की प्रोफ़ाइल फ़ोटो देखें`,
      profilePhotoTitle: 'प्रोफ़ाइल फ़ोटो',
      uploadPhotoBtn: 'फ़ोटो अपलोड करें',
      editPhotoBtn: 'फ़ोटो एडिट करें',
      photoUpdatedToast: (name) => `${name} की प्रोफ़ाइल फ़ोटो अपडेट हो गई।`,
      editNameAria: (name) => `${name} का नाम बदलें`,
      editNameModalTitle: 'चैट नाम बदलें',
      editNameModalSub: 'इस चैट के लिए अपनी पसंद का नाम या निकनेम सेट करें।',
      editNamePlaceholder: 'नया नाम लिखें...',
      saveNameBtn: 'सेव करें',
      nameUpdatedToast: (name) => `चैट का नाम बदलकर ${name} कर दिया गया।`,
      blockReportOption: 'ब्लॉक और रिपोर्ट करें',
      unblockUserOption: 'यूज़र को अनब्लॉक करें',
      blockModalTitle: (name) => `${name} को ब्लॉक और रिपोर्ट करें`,
      blockModalSub:
        'ब्लॉक करने के बाद आप इस चैट में संदेश नहीं भेज या प्राप्त कर सकेंगे, और रिपोर्ट हमारी सुरक्षा टीम को भेजी जाएगी।',
      blockReasonLabel: 'रिपोर्ट करने का कारण चुनें',
      blockReasons: {
        spam: 'स्पैम या अनचाहे संदेश',
        harassment: 'उत्पीड़न या दुर्व्यवहार',
        fake: 'फ़ेक प्रोफ़ाइल या धोखाधड़ी',
        other: 'अन्य कारण',
      },
      blockConfirmBtn: 'ब्लॉक और रिपोर्ट करें',
      blockedBanner: (name) => `आपने ${name} को ब्लॉक किया हुआ है।`,
      unblockBtn: 'अनब्लॉक करें',
      blockedToast: (name) => `${name} को ब्लॉक और रिपोर्ट कर दिया गया।`,
      unblockedToast: (name) => `${name} को अनब्लॉक कर दिया गया।`,
      mediaFilesOption: 'मीडिया और फ़ाइलें',
      mediaFilesTitle: 'साझा मीडिया और फ़ाइलें',
      mediaFilesHeaderAria: 'इस चैट के साझा मीडिया और फ़ाइलें देखें',
      photosTab: (count) => `फ़ोटो (${count})`,
      videosTab: (count) => `वीडियो (${count})`,
      filesTab: (count) => `फ़ाइलें (${count})`,
      noSharedPhotos: 'इस चैट में अभी तक कोई फ़ोटो साझा नहीं की गई है।',
      noSharedVideos: 'इस चैट में अभी तक कोई वीडियो साझा नहीं किया गया है।',
      noSharedFiles: 'इस चैट में अभी तक कोई फ़ाइल साझा नहीं की गई है।',
      uploadMediaBtn: 'फ़ोटो, वीडियो या फ़ाइल भेजें',
      attachMediaAria: 'फ़ोटो, वीडियो या फ़ाइल संलग्न करें',
      downloadFileBtn: 'खोलें / डाउनलोड',
      chatOnlyMediaHint: 'केवल इस बातचीत में साझा किए गए मीडिया और फ़ाइलें',
      previewPhotoTitle: 'फ़ोटो प्रीव्यू',
      previewVideoTitle: 'वीडियो प्रीव्यू',
      previewFileTitle: 'फ़ाइल प्रीव्यू',
      captionPlaceholder: 'कैप्शन जोड़ें (वैकल्पिक)...',
      sendShareBtn: 'भेजें / साझा करें',
      sendingBtn: 'भेजा जा रहा है...',
      cancelPreviewAria: 'प्रीव्यू रद्द करें',
      attachMenuTitle: 'चैट में साझा करें',
      attachCamera: 'कैमरा',
      attachGallery: 'गैलरी',
      attachDocuments: 'दस्तावेज़',
      attachContact: 'संपर्क',
      hdLabel: 'HD',
      hdOnLabel: 'HD क्वालिटी चालू',
      hdOffLabel: 'सामान्य क्वालिटी',
      editMediaBtn: 'एडिट',
      previewContactTitle: 'संपर्क कार्ड प्रीव्यू',
      selectContactTitle: 'संपर्क चुनें',
      searchContactsPlaceholder: 'दोस्त का नाम या शहर खोजें...',
      noContactsFound: 'कोई संपर्क नहीं मिला।',
      contactCardLabel: 'संपर्क कार्ड',
      viewContactProfileBtn: 'प्रोफ़ाइल देखें',
      messageContactBtn: 'मैसेज करें',
      phoneContactsTitle: 'फ़ोन संपर्क',
      phoneContactsSubtitle: 'चैट में साझा करने के लिए किसी भी नंबर पर टैप करें',
      searchPhoneContactsPlaceholder: 'नाम, फ़ोन नंबर या शहर खोजें...',
      syncPhoneContactsBtn: 'फ़ोन से सिंक करें',
      addNumberManuallyBtn: 'नया नंबर जोड़ें',
      manualContactNamePlaceholder: 'नाम लिखें (जैसे: राजेश शर्मा)',
      manualContactPhonePlaceholder: 'फ़ोन नंबर (जैसे: +91 98765 43210)',
      saveAndShareContactBtn: 'सेव करें और चैट में भेजें',
      callContactBtn: 'कॉल करें',
      saveContactBtn: 'सेव करें',
      savedContactBtn: 'सेव हो गया ✓',
      contactSavedToast: (name) => `${name} को संपर्कों में सेव किया गया।`,
      contactsSyncedToast: (count) => `${count} फ़ोन संपर्क जोड़े गए।`,
      invalidPhoneError: 'कृपया सही फ़ोन नंबर दर्ज करें (कम से कम 6 अंक)।',
      deviceContactsBadge: 'फ़ोन बुक',
      savedContactsBadge: 'सेव्ड',
      tapToShareHint: 'भेजें',
      attachMore: 'और',
      attachInvite: 'आमंत्रित',
      moreMenuTitle: 'त्वरित विकल्प',
      moreMenuSub: 'लाइव लोकेशन, त्वरित पोल या स्टिकर भेजें',
      shareLocationBtn: 'लाइव लोकेशन भेजें',
      shareLocationDesc: 'अपना वर्तमान शहर व GPS पिन साझा करें',
      createPollBtn: 'त्वरित पोल',
      createPollDesc: 'वोटिंग विकल्पों के साथ एक सवाल पूछें',
      quickStickersBtn: 'त्वरित स्टिकर',
      quickStickersDesc: 'एक टैप में देसी स्टिकर व शुभकामनाएं भेजें',
      locationFetchingToast: 'आपकी लाइव लोकेशन प्राप्त की जा रही है...',
      locationFallbackLabel: 'लाइव लोकेशन (भारत)',
      locationCardBadge: 'लाइव लोकेशन',
      openMapBtn: 'मैप में देखें',
      pollModalTitle: 'त्वरित पोल बनाएँ',
      pollQuestionPlaceholder: 'अपने दोस्तों से कोई सवाल पूछें...',
      pollOptionPlaceholder: (num) => `विकल्प ${num}`,
      pollAddOptionBtn: 'विकल्प जोड़ें',
      pollSendBtn: 'पोल भेजें',
      pollVoteHint: 'वोट करने के लिए किसी विकल्प पर टैप करें',
      pollTotalVotes: (count) => `${count} वोट`,
      pollQuestionError: 'कृपया पोल का सवाल और कम से कम 2 विकल्प लिखें।',
      inviteTitle: 'Social India पर आमंत्रित करें',
      inviteSub:
        'अपने दोस्तों और परिवार को 22+ भारतीय भाषाओं में जुड़ने, चैट करने और साझा करने के लिए बुलाएँ।',
      sendInviteCardBtn: 'चैट में आमंत्रण कार्ड भेजें',
      shareExternalInviteBtn: 'WhatsApp / शेयर से आमंत्रित करें',
      inviteCardBadge: 'Social India आमंत्रण',
      inviteCardHeadline: 'Social India पर मेरे साथ जुड़ें!',
      inviteCardCopyBtn: 'लिंक कॉपी करें',
      inviteLinkCopiedToast: 'आमंत्रण लिंक कॉपी हो गया! कहीं भी शेयर करें।',
      inviteSentToast: 'आमंत्रण कार्ड चैट में भेज दिया गया!',
      chatListSearchPlaceholder: 'चैट, दोस्त या संदेश खोजें...',
      noFriendThreadsFound: 'खोज से मिलता कोई चैट या दोस्त नहीं मिला।',
      voiceSearchAria: 'आवाज़ से खोजें',
      voiceSearchListeningTitle: 'सुन रहे हैं... खोजने के लिए बोलें',
      voiceSearchSub: 'किसी दोस्त का नाम, शहर या संदेश बोलें',
      voiceSearchFallbackHint:
        'यदि माइक्रोफ़ोन उपलब्ध न हो तो नीचे से सुझाव चुनें या लिखें',
      voiceSearchManualPlaceholder: 'या यहाँ लिखकर खोजें...',
      voiceSearchApplyBtn: 'खोजें',
      voiceSearchStopBtn: 'रोकें',
      voiceSearchUnsupportedToast:
        'इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है — लिखें या सुझाव चुनें।',
      voiceNoteHoldAria: 'वॉइस संदेश रिकॉर्ड करने के लिए दबाकर रखें',
      voiceNoteRecordingLabel: 'रिकॉर्डिंग',
      voiceNotePreviewLabel: 'वॉइस संदेश',
      voiceNotePlayAria: 'वॉइस संदेश चलाएँ',
      voiceNotePauseAria: 'वॉइस संदेश रोकें',
      voiceNoteDeleteAria: 'रिकॉर्डिंग हटाएँ',
      voiceNotePermissionDeniedToast:
        'माइक्रोफ़ोन की अनुमति नहीं मिली। वॉइस नोट रिकॉर्ड करने के लिए माइक की अनुमति दें।',
      voiceNoteTooShortToast:
        'वॉइस नोट रिकॉर्ड करने के लिए माइक बटन थोड़ा ज़्यादा समय तक दबाए रखें।',
      replyingToLabel: 'जवाब दे रहे हैं',
      cancelReplyAria: 'जवाब रद्द करें',
      replyYouLabel: 'आप',
      replyMediaPhoto: '📷 फ़ोटो',
      replyMediaVideo: '🎬 वीडियो',
      replyMediaVoice: '🎙️ वॉइस संदेश',
      replyMediaFile: '📄 दस्तावेज़',
      replyMediaSticker: '✨ स्टिकर',
      replyMediaGif: '🎞️ GIF',
      profileSheetSubtitle: 'चैट प्रोफ़ाइल जानकारी और विकल्प',
      chatThemeRowTitle: 'चैट थीम',
      chatThemeRowSub: 'इस चैट के लिए वॉलपेपर और बबल रंग',
      customPhotoThemeLabel: 'कस्टम फ़ोटो',
      recycleBinRowTitle: 'रीसायकल बिन',
      recycleBinCountLabel: (count) =>
        count === 0 ? 'खाली' : `${count} हटाए गए आइटम`,
      themeModalTitle: 'चैट थीम चुनें',
      themeModalSub: (name) => `केवल ${name} की चैट पर लागू होगा`,
      themePresetsTitle: 'प्रीमियम थीम्स',
      customWallpaperBtn: 'कस्टम फ़ोटो वॉलपेपर चुनें',
      changeWallpaperBtn: 'वॉलपेपर बदलें',
      removeWallpaperBtn: 'फ़ोटो हटाएं',
      wallpaperDimLabel: 'वॉलपेपर डिमनेस / डार्कनेस',
      themePreviewReceived: 'नमस्ते! यह नई थीम बहुत अच्छी लग रही है।',
      themePreviewSent: 'बिल्कुल! आपके चैट के लिए खास स्टाइल ✨',
      resetDefaultThemeBtn: 'डिफ़ॉल्ट पर रीसेट करें',
      themeUpdatedToast: (name) => `${name} के लिए चैट थीम अपडेट हो गई।`,
      themeResetToast: 'डिफ़ॉल्ट चैट थीम लागू हो गई।',
      recycleBinModalTitle: 'रीसायकल बिन',
      recycleBinModalSub: (name) => `${name} के साथ चैट से हटाए गए आइटम`,
      recycleTabChat: (count) => `चैट (${count})`,
      recycleTabPhoto: (count) => `फ़ोटो (${count})`,
      recycleTabVideo: (count) => `वीडियो (${count})`,
      recycleEmptyChat: 'इस चैट के रीसायकल बिन में कोई टेक्स्ट या वॉइस संदेश नहीं है।',
      recycleEmptyPhoto: 'इस चैट के रीसायकल बिन में कोई हटाई गई फ़ोटो नहीं है।',
      recycleEmptyVideo: 'इस चैट के रीसायकल बिन में कोई हटाया गया वीडियो नहीं है।',
      restoreBtn: 'वापस लाएं',
      deleteForeverBtn: 'हमेशा के लिए हटाएं',
      emptyBinBtn: 'बिन खाली करें',
      restoredToast: 'चैट में वापस बहाल कर दिया गया!',
      deletedForeverToast: 'हमेशा के लिए हटा दिया गया।',
      emptiedBinToast: 'इस चैट का रीसायकल बिन खाली हो गया।',
      deletedAtPrefix: 'हटाया गया',
      editNameFieldLabel: 'नाम / निकनेम',
      aboutStatusFieldLabel: 'परिचय / स्टेटस (अधिकतम 100 अक्षर)',
      aboutStatusPlaceholder: 'कोई शायरी, सुविचार, मुहावरा या अपना स्टेटस लिखें...',
      aboutQuickPresetsLabel: 'त्वरित स्टेटस जोड़ें',
      aboutQuickPresets: [
        'I am busy',
        'At work 💼',
        'Sleeping 😴',
        'Only urgent calls',
        'मुसाफ़िर हूँ यारों ✨',
        'बात करने के लिए उपलब्ध 💬',
      ],
      aboutClearBtn: 'हटाएँ',
      aboutCardTitle: 'परिचय / स्टेटस',
      aboutEmptyHint: 'कोई शायरी, मुहावरा या स्टेटस जोड़ने के लिए ✏️ दबाएँ',
      nameAndStatusUpdatedToast: (name) => `${name} का नाम व स्टेटस अपडेट हो गया।`,
    },
    profile: {
      sectionLabel: 'प्रोफ़ाइल',
      coverAlt: 'प्रोफ़ाइल कवर फ़ोटो',
      changeCover: 'कवर बदलें',
      changeAvatarAria: 'प्रोफ़ाइल फ़ोटो बदलें',
      bioPlaceholder: 'अपने बारे में लिखें...',
      bioAria: 'अपना बायो लिखें',
      editBioBtn: 'बायो बदलें',
      friendsCountBtn: (count) => `दोस्त (${count})`,
      dashboardTitle: 'प्रोफ़ेशनल डैशबोर्ड',
      privacyFriends: 'केवल दोस्त',
      privacyPublic: 'पब्लिक अकाउंट',
      privacyOnlyMe: 'केवल मैं',
      totalPostsReels: 'कुल पोस्ट्स व रील्स',
      totalViewsReach: 'कुल व्यूज़ व रीच',
      reactionsComments: 'रिएक्शन्स व कमेंट्स',
      friendsJoinedGroups: 'दोस्त व जुड़े ग्रुप्स',
      postsTab: (count) => `पोस्ट्स (${count})`,
      savedTab: (count) => `सेव (${count})`,
      alertsTab: (count) => `अलर्ट्स (${count})`,
      settingsTab: 'सेटिंग्स',
      noMyPosts: 'आपने अभी तक कोई पोस्ट साझा नहीं किया है।',
      writeFirstPost: 'पहला पोस्ट लिखें',
      noSavedPosts:
        'अभी तक कोई पोस्ट सेव नहीं किया गया है। किसी भी पोस्ट के मेन्यू से "पोस्ट सेव करें" चुनें।',
      notificationsTitle: 'नोटिफिकेशन्स',
      unreadCount: (count) => `${count} अपठित`,
      markAllRead: 'सभी पढ़े मानें',
      privacySectionTitle: 'अकाउंट और प्राइवेसी',
      privacySectionPrompt: 'चुनें कि आपके नए पोस्ट कौन देख सकता है:',
      privacyPublicBtn: 'सार्वजनिक',
      privacyFriendsBtn: 'केवल दोस्त',
      privacyOnlyMeBtn: 'केवल मैं',
      languageSectionTitle: 'ऐप की भाषा',
      languageSectionSub: '22+ भारतीय और वैश्विक भाषाओं में से अपनी पसंदीदा भाषा चुनें',
      languageSearchPlaceholder: 'भाषा खोजें (हिन्दी, भोजपुरी, தமிழ், English)...',
      languageActiveBadge: 'सक्रिय',
      languagesCountLabel: (count) => `${count} भाषाएँ उपलब्ध`,
      themeSectionTitle: 'थीम और डिस्प्ले',
      themeColorsTitle: '12 ग्लॉसी थीम रंग',
      themeColorsSub: 'बटन, नेविगेशन लाइन और ऐप एक्सेंट के लिए अपना पसंदीदा रंग चुनें',
      currentTheme: (isDark) => `वर्तमान थीम: ${isDark ? 'डार्क मोड' : 'लाइट मोड'}`,
      notifSectionTitle: 'नोटिफिकेशन और साउंड सेटिंग्स',
      notifSectionSub: 'अलर्ट मोड, वाइब्रेशन, स्क्रीन प्रेस टोन व नोटिफिकेशन ध्वनि',
      notifEnabled: 'चालू है',
      notifDisabled: 'बंद है',
      soundSettings: {
        modeHeading: 'नोटिफिकेशन मोड चुनें',
        modes: {
          only_tone: 'केवल टोन',
          only_vibrate: 'केवल वाइब्रेट',
          tone_and_vibrate: 'टोन + वाइब्रेट',
          manual: 'मैनुअल / कस्टम',
        },
        modeHints: {
          only_tone: 'केवल ध्वनि बजेगी, वाइब्रेशन बंद रहेगा',
          only_vibrate: 'ध्वनि मौन रहेगी, केवल फोन वाइब्रेट होगा',
          tone_and_vibrate: 'नोटिफिकेशन आने पर टोन और वाइब्रेशन दोनों होंगे',
          manual: 'संदेश, लाइक, कमेंट और फ्रेंड रिक्वेस्ट के लिए अलग नियम सेट करें',
        },
        customHeading: 'कस्टम अलर्ट प्राथमिकताएँ',
        customLabels: {
          messages: 'संदेश (Messages)',
          likes: 'लाइक व रिएक्शन्स (Likes)',
          comments: 'कमेंट्स (Comments)',
          friendRequests: 'फ्रेंड रिक्वेस्ट (Friend Requests)',
          silentMute: 'साइलेंट / म्यूट (सभी ध्वनि व वाइब्रेशन बंद)',
        },
        notifToneLabel: 'नोटिफिकेशन टोन',
        notifToneSub: 'नए संदेश व अलर्ट आने पर बजने वाली ध्वनि चुनें',
        chooseToneBtn: 'टोन चुनें',
        testFeedbackBtn: 'टेस्ट करें',
        screenPressTitle: 'स्क्रीन प्रेस टोन (टच साउंड)',
        screenPressSub: 'बटन, टैब, लाइक और नेविगेशन आइकन टैप करने पर हल्की ध्वनि',
        screenPressToneLabel: 'स्क्रीन प्रेस टोन चुनें',
        toneModalNotifTitle: 'नोटिफिकेशन टोन चुनें',
        toneModalPressTitle: 'स्क्रीन प्रेस टोन चुनें',
        toneModalHint: 'लाइव प्रीव्यू सुनने के लिए किसी भी टोन पर टैप करें, फिर सेट करें दबाएँ',
        setToneBtn: 'टोन सेट करें',
        volumeLabel: 'साउंड वॉल्यूम (Sound Volume)',
        volumeDownAria: 'वॉल्यूम कम करें',
        volumeUpAria: 'वॉल्यूम बढ़ाएँ',
        vibrationNote:
          'नोट: ब्राउज़र में वाइब्रेशन काम करने के लिए सुनिश्चित करें कि फोन बैटरी सेवर या DND मोड में न हो।',
      },
      dataSectionTitle: 'डेटा और स्टोरेज',
      dataSectionPrompt:
        'यदि आप फ़ीड, रील्स और मार्केटप्लेस को शुरुआती डेटा पर रीसेट करना चाहते हैं:',
      confirmResetBtn: 'हाँ, रीसेट करें',
      resetBtn: 'डिफ़ॉल्ट फ़ीड रीसेट करें',
      aboutSection: {
        title: 'परिचय (About)',
        editBtn: 'संपादित करें',
        emptyHint: 'अपनी शिक्षा, कार्य, कॉलेज और शौक जोड़ने के लिए प्रोफ़ाइल संपादित करें।',
        locationLabel: 'स्थान',
        qualificationLabel: 'योग्यता / शिक्षा',
        collegeLabel: 'कॉलेज / विश्वविद्यालय',
        workLabel: 'कार्य / व्यवसाय',
        hobbiesLabel: 'शौक व रुचियाँ',
        bioLabel: 'अन्य जानकारी',
      },
      locationPicker: {
        sectionTitle: 'स्थान और लाइव मैप पिकर',
        sectionSub: 'मानचित्र पर पिन लगाएँ, शहर खोजें या GPS से अपना स्थान सेट करें',
        searchPlaceholder: 'शहर या क्षेत्र खोजें (जैसे: पटना, गया, दिल्ली, मुंबई)...',
        searchBtn: 'खोजें',
        detectGpsBtn: 'मेरा वर्तमान स्थान पहचानें (GPS)',
        detectingGps: 'स्थान खोजा जा रहा है...',
        saveLocationBtn: 'स्थान सेव करें',
        savedLocationToast: 'आपका लाइव स्थान प्रोफ़ाइल व सेटिंग्स में अपडेट हो गया!',
        currentLocationLabel: 'वर्तमान सहेजा गया स्थान',
        quickCitiesLabel: 'प्रमुख भारतीय शहर:',
        dragPinHint: 'पिन को खींचें या मानचित्र पर कहीं भी टैप करके स्थान चुनें',
        gpsErrorPermission: 'GPS अनुमति नहीं मिली। कृपया लोकेशन एक्सेस चालू करें या नीचे शहर खोजें।',
        gpsErrorUnavailable: 'इस डिवाइस पर GPS उपलब्ध नहीं है। कृपया शहर खोजें या मैप पर टैप करें।',
        noResultsFound: 'कोई स्थान नहीं मिला। कृपया दूसरा शहर या क्षेत्र आज़माएँ।',
        coordinatesLabel: 'निर्देशांक',
        selectedAddressLabel: 'चुना गया स्थान / शहर',
      },
      lockProfile: {
        lockBtn: 'प्रोफ़ाइल लॉक करें',
        unlockBtn: 'प्रोफ़ाइल अनलॉक करें',
        lockedBannerTitle: 'आपने अपनी प्रोफ़ाइल लॉक कर दी है',
        lockedBannerSub:
          'फ़ोन व ईमेल सार्वजनिक दृश्य से छिपे हैं, और केवल आपके दोस्त ही पोस्ट्स, स्टोरीज़ व प्रोफ़ाइल फ़ोटो को बड़ा करके देख सकते हैं।',
        unlockedHint: 'अतिरिक्त सुरक्षा के लिए अपनी प्रोफ़ाइल लॉक करें।',
        previewPublicBtn: 'सार्वजनिक दृश्य देखें',
        exitPreviewBtn: 'सामान्य दृश्य पर लौटें',
        publicPreviewNotice: 'सार्वजनिक दर्शक आपकी लॉक की गई प्रोफ़ाइल ऐसे देखते हैं।',
        contactHiddenLabel: 'संपर्क जानकारी निजी है',
        avatarZoomLocked: 'प्रोफ़ाइल लॉक होने पर फ़ोटो ज़ूम केवल दोस्तों के लिए उपलब्ध है।',
        postsRestrictedBanner:
          'यह प्रोफ़ाइल लॉक है — केवल जुड़े हुए दोस्त ही इस यूज़र के पोस्ट्स देख सकते हैं।',
        storiesRestrictedNote: 'लॉक प्रोफ़ाइल सक्रिय: आपकी स्टोरीज़ केवल दोस्तों तक सीमित हैं।',
        lockedStatusTag: 'लॉक है',
        unlockedStatusTag: 'खुला है',
        toggleTitle: 'प्रोफ़ाइल लॉक',
        toggleSub: 'अपनी फ़ोटो, पोस्ट्स और संपर्क जानकारी को अजनबियों से सुरक्षित रखें',
      },
      personalDetails: {
        sectionTitle: 'व्यक्तिगत जानकारी',
        sectionSub: 'अपना नाम, शिक्षा, कॉलेज, कार्य, शौक, स्थान और बायो अपडेट करें',
        editProfileBtn: 'प्रोफ़ाइल बदलें',
        modalTitle: 'व्यक्तिगत जानकारी संपादित करें',
        fullNameLabel: 'पूरा नाम',
        fullNamePlaceholder: 'आपका पूरा नाम लिखें',
        usernameLabel: 'यूज़रनेम',
        usernamePlaceholder: 'जैसे: faiyazul.ali',
        emailLabel: 'ईमेल पता',
        emailPlaceholder: 'name@example.com',
        phoneLabel: 'मोबाइल नंबर',
        phonePlaceholder: '+91 98765 43210',
        dobLabel: 'जन्मतिथि',
        genderLabel: 'लिंग',
        genderOptions: {
          male: 'पुरुष',
          female: 'महिला',
          other: 'अन्य',
          prefer_not_to_say: 'नहीं बताना चाहते',
        },
        cityLabel: 'स्थान / शहर',
        cityPlaceholder: 'जैसे: पटना, बिहार',
        qualificationLabel: 'शैक्षणिक योग्यता',
        qualificationPlaceholder: 'जैसे: B.Tech, Graduate, Post Graduate, 12th',
        collegeLabel: 'कॉलेज / विश्वविद्यालय',
        collegePlaceholder: 'जैसे: पटना विश्वविद्यालय, NIT पटना',
        workTitleLabel: 'कार्य / पद',
        workTitlePlaceholder: 'जैसे: सॉफ़्टवेयर इंजीनियर, क्रिएटर, छात्र',
        workCompanyLabel: 'कंपनी / व्यवसाय',
        workCompanyPlaceholder: 'जैसे: Social India, स्व-व्यवसाय',
        hobbiesLabel: 'शौक व रुचियाँ',
        hobbiesPlaceholder: 'अपना शौक लिखें (जैसे: शतरंज)...',
        addHobbyBtn: 'जोड़ें',
        bioLabel: 'अन्य जानकारी / बायो',
        nameRequired: 'कृपया अपना पूरा नाम दर्ज करें।',
        usernameRequired: 'कृपया एक मान्य यूज़रनेम दर्ज करें।',
        saveChangesBtn: 'जानकारी सेव करें',
        savedToast: 'आपकी व्यक्तिगत जानकारी सफलतापूर्वक सेव हो गई।',
        notSet: 'सेट नहीं है',
      },
      privacySecurity: {
        sectionTitle: 'प्राइवेसी और सुरक्षा केंद्र',
        sectionSub: 'पासवर्ड, दो-स्तरीय सुरक्षा, पोस्ट प्राइवेसी और सक्रिय सत्र प्रबंधित करें',
        futurePostsLabel: 'आपके भविष्य के पोस्ट कौन देख सकता है',
        changePasswordTitle: 'पासवर्ड बदलें',
        changePasswordSub: 'अपने खाते की सुरक्षा के लिए मजबूत पासवर्ड रखें',
        starterHint: 'शुरुआती डिफ़ॉल्ट पासवर्ड: 123456',
        oldPasswordLabel: 'पुराना पासवर्ड',
        newPasswordLabel: 'नया पासवर्ड',
        confirmPasswordLabel: 'नया पासवर्ड दोबारा लिखें',
        passwordOldError: 'पुराना पासवर्ड सही नहीं है।',
        passwordLengthError: 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
        passwordMismatchError: 'नया पासवर्ड और पुष्टि पासवर्ड मेल नहीं खाते।',
        updatePasswordBtn: 'पासवर्ड अपडेट करें',
        passwordUpdatedToast: 'पासवर्ड सफलतापूर्वक बदल दिया गया।',
        twoFactorTitle: 'दो-स्तरीय सुरक्षा',
        twoFactorSub: 'लॉगिन करते समय 6 अंकों के सुरक्षा कोड से अतिरिक्त सुरक्षा पाएं',
        twoFactorEnabledBadge: 'सक्रिय',
        twoFactorDisabledBadge: 'बंद',
        twoFactorSetupPrompt: 'चालू करने के लिए नीचे दिखाया गया 6 अंकों का सुरक्षा कोड दर्ज करें:',
        twoFactorCodeLabel: 'सुरक्षा कोड',
        twoFactorCodePlaceholder: '6 अंकों का कोड लिखें',
        twoFactorDemoCodeNote: (code) => `सत्यापन कोड: ${code}`,
        twoFactorCodeError: 'कृपया सही 6 अंकों का सत्यापन कोड दर्ज करें।',
        twoFactorVerifyBtn: 'सत्यापित करें व चालू करें',
        twoFactorEnabledToast: 'दो-स्तरीय सुरक्षा चालू कर दी गई है।',
        twoFactorDisabledToast: 'दो-स्तरीय सुरक्षा बंद कर दी गई है।',
        sessionsTitle: 'लॉगिन गतिविधि और सक्रिय सत्र',
        sessionsSub: 'जाँचें कि आपका खाता कहाँ-कहाँ लॉगिन है',
        androidDevice: 'एंड्रॉइड मोबाइल',
        iosDevice: 'आईफ़ोन / आईपैड',
        desktopDevice: 'वेब ब्राउज़र',
        activeNow: 'अभी सक्रिय',
        recentSession: (time) => `${time} पहले सक्रिय`,
        logoutAllBtn: 'सभी डिवाइस से लॉग आउट करें',
        logoutAllConfirmTitle: 'क्या आप सभी सक्रिय डिवाइस से लॉग आउट करना चाहते हैं?',
        logoutAllConfirmBtn: 'हाँ, सभी से लॉग आउट करें',
        sessionsClearedToast: 'सभी अन्य डिवाइस से सत्र सफलतापूर्वक समाप्त कर दिए गए।',
      },
    },
    notifications: {
      sectionLabel: 'नोटिफिकेशन्स',
      title: 'नोटिफिकेशन्स',
      totalCount: (count) => `${count} कुल सूचनाएं`,
      unreadCount: (count) => `${count} अपठित`,
      markAllRead: 'सभी पढ़े हुए मानें',
      empty: 'अभी कोई नया नोटिफिकेशन नहीं है।',
      newBadge: 'नया',
      sendWishBtn: 'शुभकामना भेजें',
      wishSentBtn: 'शुभकामना भेजी ✓',
      wishSentToast: (name) => `${name} को जन्मदिन की शुभकामना भेज दी गई!`,
      birthdayWishMessage: (name) =>
        `🎂 जन्मदिन मुबारक हो ${name}! आपका आने वाला साल खुशियों और सफलता से भरा रहे! 🎉`,
      contentUnavailableToast: 'यह सामग्री अब उपलब्ध नहीं है — होम फ़ीड दिखाया जा रहा है।',
      postDetailModalTitle: 'पोस्ट विवरण और टिप्पणियाँ',
      acceptBtn: 'स्वीकार करें',
      declineBtn: 'अस्वीकार करें',
      acceptedLabel: 'स्वीकृत ✓',
      declinedLabel: 'अस्वीकृत',
      typeLabels: {
        post: 'पोस्ट अपडेट',
        reel: 'रील / वीडियो',
        story: 'स्टोरी',
        follow: 'नया फ़ॉलोअर',
        like: 'पोस्ट लाइक',
        comment: 'टिप्पणी',
        reaction: 'रिएक्शन',
        follower: 'नया फ़ॉलोअर',
        friend_request: 'फ्रेंड रिक्वेस्ट',
        friend_accept: 'रिक्वेस्ट स्वीकृत',
        friend_decline: 'रिक्वेस्ट अपडेट',
        birthday: 'जन्मदिन',
        system: 'अलर्ट',
      },
    },
    userProfile: {
      backToFeed: 'फ़ीड पर लौटें',
      backToChat: 'चैट पर लौटें',
      followingStatus: 'फ़ॉलो कर रहे हैं',
      notFollowingStatus: 'फ़ॉलो नहीं किया गया',
      viewProfileAria: (name) => `${name} की प्रोफ़ाइल देखें`,
      addFriendBtn: 'फ़ॉलो',
      followBackBtn: 'फ़ॉलो बैक करें',
      requestSentBtn: 'रिक्वेस्ट भेजी गई',
      friendsAddedBtn: 'दोस्त जुड़े',
      messageBtn: 'संदेश भेजें',
      editOwnProfileBtn: 'प्रोफ़ाइल संपादित करें',
      postsTab: (count) => `पोस्ट्स (${count})`,
      photosTab: (count) => `फ़ोटो (${count})`,
      videosTab: (count) => `वीडियो (${count})`,
      friendsTab: (count) => `दोस्त (${count})`,
      noPosts: (name) => `${name} ने अभी तक कोई पोस्ट साझा नहीं किया है।`,
      noPhotos: (name) => `${name} द्वारा अभी तक कोई फ़ोटो अपलोड नहीं की गई है।`,
      noVideos: (name) => `${name} द्वारा अभी तक कोई वीडियो अपलोड नहीं किया गया है।`,
      noFriends: 'अभी कोई जुड़ा हुआ दोस्त सूचीबद्ध नहीं है।',
      mutualFriends: (count) => `${count} आपसी दोस्त`,
      coverAlt: (name) => `${name} की कवर फ़ोटो`,
    },
    emojiGifPicker: {
      triggerAria: '3D इमोजी, 3D GIF और स्टिकर स्टूडियो खोलें',
      studioTitle: '3D इमोजी व स्टिकर स्टूडियो',
      emojisTab: '3D इमोजी',
      gifsTab: '3D GIFs',
      stickersTab: 'स्टिकर्स',
      insertMode: 'टेक्स्ट में जोड़ें',
      stickerMode: '3D स्टिकर भेजें',
      searchEmojisPlaceholder: 'खोजें...',
      noEmojisFound: 'कोई मिलता-जुलता इमोजी नहीं मिला।',
      searchGifsPlaceholder: '3D GIF खोजें...',
      noGifsFound: 'कोई मिलता-जुलता 3D GIF नहीं मिला।',
      searchStickersPlaceholder: 'स्टिकर खोजें...',
      noStickersFound: 'कोई मिलता-जुलता स्टिकर नहीं मिला।',
      removeAttachment: 'अटैचमेंट हटाएँ',
      emojiCategories: {
        all: 'सभी',
        smileys_love: 'मुस्कान',
        reactions_hands: 'हाथ',
        desi_festival: 'देसी',
        animals_nature: 'प्रकृति',
        food_party: 'खाना',
      },
      gifCategories: {
        all: 'सभी',
        funny: 'मज़ेदार',
        love: 'प्यार',
        desi: 'देसी',
        hype: 'जोश',
        moods: 'मूड',
      },
      stickerCategories: {
        all: 'सभी',
        desi: 'देसी',
        greetings: 'बधाई',
        emotions: 'भाव',
        celebration: 'जश्न',
      },
    },
    shareSheet: {
      title: 'पोस्ट शेयर करें',
      videoTitle: 'वीडियो शेयर करें',
      marketTitle: 'प्रोडक्ट शेयर करें',
      marketBadge: 'मार्केटप्लेस',
      sendToFriendsHeading: 'दोस्तों को भेजें',
      moreFriends: 'और दोस्त',
      allFriendsTitle: 'सभी दोस्तों को चुनें',
      backBtn: 'वापस',
      searchFriendsPlaceholder: 'नाम या शहर से दोस्त खोजें...',
      noFriendsFound: 'कोई मिलता-जुलता दोस्त नहीं मिला।',
      friendBadge: 'दोस्त',
      selectedCount: (count) => `${count} चुने गए`,
      optionalMessagePlaceholder: 'कोई संदेश लिखें (वैकल्पिक)...',
      sendBtn: 'भेजें',
      sendToCountBtn: (count) => `भेजें (${count})`,
      shareAppsHeading: 'ऐप्स से शेयर या कॉपी करें',
      whatsapp: 'व्हाट्सएप',
      facebook: 'फ़ेसबुक',
      instagram: 'इंस्टाग्राम',
      copyLink: 'लिंक कॉपी करें',
      copied: 'कॉपी हुआ',
      moreApps: 'अन्य ऐप्स',
      sentSuccessToast: (count) =>
        count === 1
          ? 'संदेश सफलतापूर्वक भेजा गया!'
          : `${count} दोस्तों को सफलतापूर्वक भेजा गया!`,
      linkCopiedToast: 'लिंक और कैप्शन कॉपी हो गया! कहीं भी पेस्ट करें।',
      appOpenedToast: (appName) => `कैप्शन व लिंक कॉपी हो गया — ${appName} खुल रहा है...`,
      instagramCopiedToast: 'कैप्शन व लिंक कॉपी हो गया! इंस्टाग्राम में पेस्ट करें।',
      shareFallbackToast: 'शेयर टेक्स्ट व लिंक कॉपी हो गया! कहीं भी पेस्ट करें।',
      videoFallbackCaption: 'यह वीडियो देखें',
      postFallbackCaption: 'यह पोस्ट देखें',
      videoBadge: 'वीडियो',
      photoBadge: 'फ़ोटो',
    },
};

export const baseEnDictionary: TranslationDictionary = {
    common: {
      brandName: 'Social India',
      brandShort: 'S INDIA',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      done: 'Done',
      delete: 'Delete',
      cancelShort: 'Cancel',
      edit: 'Edit',
      send: 'Send',
      seeAll: 'See All',
      justNow: 'Just now',
      founderAdmin: 'Founder Admin',
      verifiedAccount: 'Verified Account',
      gallery: 'Gallery',
      camera: 'Camera',
      photoTooLarge: 'Photo must be smaller than 15 MB.',
      photoOnly: 'Please select an image file only.',
      photoReadError: 'Could not read that photo.',
    },
    nav: {
      mainLabel: 'Main Navigation',
      mobileLabel: 'Mobile Navigation',
      home: 'Home',
      reels: 'Videos',
      market: 'Market',
      chat: 'Chat',
      profile: 'Profile',
      search: 'Search',
      closeSearch: 'Close Search',
      searchPlaceholder: 'Search posts, groups, items, or users...',
      createNew: 'Create',
      menuSettings: 'Menu and Settings',
      refresh: 'Refresh',
      notificationsBell: 'Notifications & Alerts',
    },
    subNav: {
      publicFeed: 'Public Feed',
      groupsCount: (count) => `Groups (${count})`,
      friendsCount: (count) => `Friends (${count})`,
    },
    sidebar: {
      postsCount: (count) => `${count} Posts`,
      savedCount: (count) => `${count} Saved`,
      saved: 'Saved Posts',
      settings: 'Settings',
      suggestedFriends: 'Suggested Friends',
      mutualFriends: (count) => `${count} mutual friends`,
      communityGroups: 'Community Groups',
      membersCount: (count) => `${count} members`,
    },
    login: {
      tagline: "India's Own Independent Social Network",
      subtitle:
        'Live video streaming, multi-emoji reactions, Indian community groups, Reels, Marketplace, and live chat — all in one place.',
      coverAlt: 'Social India Community',
      featureLive: 'Live Video',
      featureGroups: 'Groups',
      featureReels: 'Reels',
      featureMarket: 'Marketplace',
      joinHeading: 'Join Social India',
      joinSub: 'Enter your name and email or mobile number to get started.',
      nameLabel: 'Full Name',
      namePlaceholder: 'Enter your full name',
      contactLabel: 'Email or Mobile Number',
      contactPlaceholder: 'Enter email or mobile number',
      nameRequired: 'Please enter your full name.',
      contactRequired: 'Please enter your email or mobile number.',
      submitBtn: 'Log In or Create Account',
      orDivider: 'or',
      demoBtn: 'Demo Admin Login',
      switchToLight: 'Switch to Light Mode',
      switchToDark: 'Switch to Dark Mode',
      defaultBio:
        'Creator & Member of Social India (S India) — Connecting people across India.',
      adminBio: 'Founder and Admin of Social India.',
    },
    createMenu: {
      dialogLabel: 'Create Menu',
      title: 'Create on Social India',
      subtitle: 'Choose what you want to share with the community today',
      createPostTitle: 'Create Post',
      createPostSub: 'Open the post composer and share your thoughts',
      openCameraTitle: 'Open Camera',
      openCameraSub: 'Take a photo directly with the in-app live camera',
      uploadStudioTitle: 'Upload & Crop Photo Studio',
      uploadStudioSub: 'Pick a photo and crop, rotate, filter & adjust brightness',
      addStoryTitle: 'Add Story',
      addStorySub: 'Upload a photo story with a caption to the Stories bar',
      createReelTitle: 'Create Reel',
      createReelSub: 'Pick a short video and play it in the Reels tab',
      goLiveTitle: 'Go Live',
      goLiveSub: 'Start a live stream video preview cleanly',
    },
    appMenu: {
      dialogLabel: 'Main Menu',
      title: 'Menu',
      seeProfile: 'View your profile',
      dashboardTitle: 'Professional Dashboard',
      dashboardMeta: (posts, views) => `${posts} posts · ${views} views`,
      savedTitle: 'Saved Posts',
      savedMeta: (count) => `${count} saved items`,
      groupsTitle: 'Groups',
      groupsMeta: (count) => `${count} communities`,
      marketTitle: 'Marketplace',
      marketMeta: (count) => `${count} listings`,
      languageTitle: 'Language',
      languageSub: 'Switch between Hindi and English',
      hindiLabel: 'हिन्दी',
      englishLabel: 'English',
      darkModeTitle: 'Dark Mode',
      darkModeOn: 'On — Tap for Light Mode',
      darkModeOff: 'Off — Tap for Dark Mode',
      on: 'On',
      off: 'Off',
      privacySettingsTitle: 'Privacy & Settings',
      privacySettingsSub: 'Post privacy, alerts & data reset',
      logout: 'Log Out',
    },
    stories: {
      sectionLabel: 'Stories',
      createStory: 'Create Story',
      addStoryTitle: 'Add New Story',
      previewAlt: 'Story Preview',
      captionLabel: 'Story Caption',
      captionPlaceholder: 'Write about today’s special moment...',
      captionRequired: 'Please enter a short caption for your story.',
      shareStoryBtn: 'Share Story',
      storyOf: (name) => `${name}'s Story`,
      closeStory: 'Close Story',
      prevStory: 'Previous Story',
      nextStory: 'Next Story',
      replyPlaceholder: (name) => `Reply to ${name}...`,
      replyAria: 'Reply to story',
      replySentToast: (name) => `Reply sent to ${name}.`,
      replyPrefix: 'Story reply:',
    },
    composer: {
      sectionLabel: 'Create Post',
      placeholder: "What's on your mind?",
      ariaLabel: 'Write a post',
      previewAlt: 'Uploaded photo preview',
      cropEditBtn: 'Crop & Edit',
      removeMedia: 'Remove Media',
      camera: 'Camera',
      photo: 'Photo',
      video: 'Video',
      live: 'Live',
      postBtn: 'Post',
      videoOnly: 'Please select an MP4, MOV, or WEBM video file only.',
      videoTooLarge: 'Video must be smaller than 1 GB.',
      unsupportedFormat: 'Unsupported media format. Please choose JPG, JPEG, PNG, MP4, or MOV.',
      uploadingStatus: (percent) => `Uploading media... ${percent}%`,
      uploadSuccess: 'Media uploaded and posted successfully.',
      uploadError: 'Failed to upload media. Please try again.',
    },
    postCard: {
      pinnedBanner: 'Pinned Post',
      savedBadge: 'Saved',
      optionsAria: 'Post Options',
      editCancel: 'Cancel',
      editSave: 'Save',
      editedTag: 'Edited',
      viewFullPhoto: (name) => `View ${name}'s photo full screen`,
      sharedPhotoAlt: (name) => `Photo shared by ${name}`,
      reactionsCount: (count) => `${count} Reactions`,
      commentsCount: (count) => `${count} Comments`,
      chooseReaction: 'Choose Reaction',
      like: 'Like',
      moreReactions: 'Choose another reaction',
      comment: 'Comment',
      share: 'Share',
      copied: 'Copied',
      commentPlaceholder: 'Write a comment...',
      commentAria: 'Write a comment',
      menuTitle: 'Post Options',
      savePost: 'Save Post',
      removeSavedPost: 'Remove from Saved Posts',
      pinPost: 'Pin to Top of Feed',
      unpinPost: 'Unpin Post',
      copyTextLink: 'Copy Text & Link',
      editPost: 'Edit Caption',
      deletePost: 'Delete Post',
      deleteConfirm: 'Delete this post?',
      muteVideoAria: 'Mute video',
      unmuteVideoAria: 'Unmute video',
      commentsModalTitle: (count) => `Comments (${count})`,
      noCommentsYet: 'No comments yet. Be the first to comment!',
      videoUnavailable: 'Video could not be loaded.',
      videoRetryBtn: 'Try again',
      videoLoading: 'Loading video...',
      reactionsModalTitle: 'Reactions',
      allReactionsTab: 'All',
      noReactionsYet: 'No reactions yet. Be the first to react!',
      addFriend: 'Follow',
      friendAdded: 'Following',
      youLabel: 'You',
      viewReactionsAria: (count) => `View ${count} reactions`,
    },
    reactions: {
      like: 'Like',
      love: 'Love',
      care: 'Care',
      haha: 'Haha',
      wow: 'Wow',
      sad: 'Sad',
      angry: 'Angry',
      fire: 'Fire',
      clap: 'Clap',
      namaste: 'Namaste',
    },
    feed: {
      noSearchPosts: (query) => `No posts found for "${query}".`,
      noPosts: 'No posts in the feed yet. Share your first post above!',
      resetSearch: 'Reset Search',
      liveSummaryPrefix: '🔴 Live Stream:',
      liveDurationSuffix: 'Live',
      postPublishedNotif: 'Your new post is now live.',
      friendAddedNotif: (name) => `You and ${name} are now friends.`,
      friendRequestSentNotif: (name) => `Friend request sent to ${name}.`,
      newCommentNotif: (name) => `You commented on ${name}'s post.`,
      reelPublishedNotif: 'Your new Reel is now live.',
      marketListedNotif: (title) => `Marketplace listing "${title}" added.`,
      groupJoinedNotif: (name) => `You joined "${name}".`,
      groupCreatedNotif: (name) => `Created community group "${name}".`,
      storyAddedNotif: 'Your new story has been added.',
      liveEndedNotif: 'Your live stream was shared as a post.',
      sellerChatMessage: (title, price) =>
        `Hi! I'm interested in your listing "${title}" (${price}). Is it still available?`,
    },
    cameraModal: {
      photoDialogLabel: 'In-App Live Camera',
      liveDialogLabel: 'Live Broadcast',
      bgAlt: 'Camera Studio Background',
      unavailableError: 'Camera hardware is unavailable in this browser/WebView. You can still choose a photo or video from Gallery.',
      permissionError: 'Camera permission was denied. Please allow camera access and tap Retry.',
      galleryLoadError: 'Could not load that media file. Please try another photo or video.',
      cameraTemporarilyOff: 'Camera is temporarily turned off',
      startingCamera: 'Starting camera...',
      retryingCamera: 'Requesting camera permission...',
      enableRetryBtn: 'Allow Camera / Retry',
      demoModeBadge: '',
      demoCaptureHint: '',
      inAppCameraTitle: 'Live Camera',
      backLabel: 'Back',
      frontLabel: 'Front',
      flipAria: 'Flip Camera',
      flipBtn: 'Flip',
      closeAria: 'Close Camera',
      chooseGallery: 'Choose from Gallery',
      loadingGallery: 'Loading...',
      captureAria: 'Capture Photo',
      startRecordAria: 'Start Video Recording',
      stopRecordAria: 'Stop Video Recording',
      photoModeBtn: 'Photo',
      videoModeBtn: 'Video',
      openNativeCamera: '',
      selfieBtn: 'Selfie',
      backBtn: 'Back',
      captureHint: 'Capture a photo, record video, or pick from Gallery',
      liveTitleDefault: 'Live discussion on Social India',
      liveTitlePlaceholder: 'Enter a title for your live video...',
      liveTitleLabel: 'Live Title',
      micLabel: 'Mic',
      micMuted: 'Muted',
      muteMicAria: 'Mute Mic',
      unmuteMicAria: 'Unmute Mic',
      camLabel: 'Camera',
      camOff: 'Camera Off',
      turnOnCamAria: 'Turn Camera On',
      turnOffCamAria: 'Turn Camera Off',
      endAndPostLive: 'End Live & Post',
      snapshotLabel: (name) => `${name} · Camera Snapshot`,
      liveEndedTag: 'Live',
      permissionDeniedTitle: 'Camera Permission Required',
      permissionDeniedDesc: 'Allow camera permission to take photos or record videos, or pick a file from Gallery below.',
      insecureContextError: 'A secure HTTPS connection is required to open the device camera.',
      hardwareBusyError: 'Camera is currently in use by another app or tab. Close it and tap Retry.',
      noCameraError: 'No camera was found on this device. You can upload a photo or video from Gallery.',
      initFailedError: 'Camera failed to initialize. Please tap Retry.',
      switchUnavailableError: 'Only one camera is available or the requested camera lens is unavailable.',
      micDeniedNotice: 'Microphone permission denied — video will record without sound.',
      allowMicBtn: 'Allow Mic',
      tapToStartBtn: 'Tap to Start Camera Preview',
      captureFailedError: 'Could not capture photo from camera. Please try again.',
      recordFailedError: 'Video recording failed. Please try again.',
      unsupportedFormatError: 'Unsupported format. Supported: JPG, JPEG, PNG, MP4, MOV.',
      fileTooLargeError: 'Selected file exceeds the allowed size limit.',
      retakeBtn: 'Retake',
      uploadBtn: 'Upload',
      uploadingProgress: (percent) => `Uploading... ${percent}%`,
      uploadFailedError: 'Upload failed. Check your connection and try again.',
      uploadSuccessMsg: 'Media uploaded successfully.',
      previewCaptionPlaceholder: 'Write a caption (optional)...',
      photoPreviewTitle: 'Photo Preview',
      videoPreviewTitle: 'Video Preview',
      qualityMaxBtn: 'MAX',
      quality1080Btn: '1080p',
      quality720Btn: '720p',
      qualityCycleAria: 'Cycle camera resolution quality',
      torchOnAria: 'Turn flash off',
      torchOffAria: 'Turn flash on',
      gridOnAria: 'Hide rule of thirds grid',
      gridOffAria: 'Show rule of thirds grid',
      timerCycleAria: 'Cycle self-timer',
      timerOffLabel: 'Off',
      timerSecondsLabel: (seconds) => `${seconds}s`,
      exposureAria: 'Toggle exposure compensation',
      exposureLabel: 'Exposure',
      zoomLabel: 'Zoom',
      editPhotoBtn: 'Edit',
      focusLockedLabel: 'Focus',
      compressedSizeLabel: (mb) => `Compressed size: ${mb} MB`,
      videoSizeLabel: (mb) => `File size: ${mb} MB`,
      emptyFileError: 'Media file is empty. Please capture again or choose another file.',
    },
    photoStudio: {
      dialogLabel: 'Photo Crop & Filter Studio',
      title: 'Photo Studio',
      loading: 'Loading photo...',
      zoom: 'Zoom',
      brightness: 'Brightness',
      rotate90: 'Rotate 90°',
      flip: 'Flip',
      reset: 'Reset',
      aspects: {
        original: 'Original',
        square: 'Square 1:1',
        ratio43: '4:3',
        ratio169: '16:9',
      },
      filters: {
        normal: 'Normal',
        bright: 'Bright',
        bw: 'B&W',
        warm: 'Warm',
        vintage: 'Vintage',
      },
    },
    lightbox: {
      photoOf: (name) => `${name}'s Photo`,
      closePhoto: 'Close Photo',
    },
    reels: {
      sectionLabel: 'Videos & Watch',
      title: 'Videos & Watch',
      availableCount: (count) =>
        `${count} ${count === 1 ? 'video' : 'videos'} available`,
      addBtn: 'Upload Video',
      uploadShortBtn: 'Upload',
      recordCameraBtn: 'Record Video',
      recordShortBtn: 'Record',
      uploadFirstBtn: 'Upload First Video',
      forYouTab: 'For You',
      followingTab: 'Following',
      followingEmptyTitle: 'Follow friends to see their videos here',
      followingEmptyHint: 'Videos shared by friends and people you follow will appear in this feed.',
      switchToForYouBtn: 'Back to For You',
      noSearchReels: (query) => `No videos found for "${query}".`,
      noReels: 'No videos have been uploaded yet.',
      noReelsHint:
        'Videos uploaded from the Home feed, Camera, or here appear automatically.',
      reelAlt: (name, caption) => `${name}'s Video: ${caption}`,
      deleteReelAria: 'Delete Video',
      shareReelAria: 'Share Video',
      copied: 'Copied',
      share: 'Share',
      modalTitle: 'Upload New Video',
      chooseMedia: 'Choose Video',
      emptyPreviewPlaceholder: 'Select a video from gallery or record with camera',
      previewAlt: 'Video Preview',
      captionLabel: 'Video Caption',
      captionPlaceholder: 'Write something about this video...',
      captionRequired: 'Please enter a caption for your video.',
      videoRequired: 'Please select a video file to upload.',
      mediaTypeError: 'Please select a supported video file only.',
      mediaSizeError: 'Video file size must be under 1 GB.',
      postBtn: 'Post Video',
    },
    market: {
      sectionLabel: 'Marketplace',
      title: 'Marketplace',
      availableCount: (count) => `${count} items available`,
      sellBtn: 'Sell Item',
      noSearchItems: (query) => `No items found for "${query}".`,
      noItemsInCategory: 'No items listed in this category yet.',
      deleteListingAria: 'Delete Listing',
      chatSeller: 'Chat with Seller',
      modalAria: 'Sell New Item',
      modalTitle: 'List New Item',
      choosePhoto: 'Choose Photo',
      chooseGalleryBtn: 'Upload Photos from Gallery (Up to 5)',
      addPhotoShort: '+ Add Photo',
      previewAlt: 'Item Preview',
      itemTitleLabel: 'Item Name',
      itemTitlePlaceholder: 'e.g., Laptop, Bicycle, Sofa...',
      priceLabel: 'Price (₹)',
      pricePlaceholder: '5000',
      cityLabel: 'City',
      cityPlaceholder: 'Lucknow',
      categoryLabel: 'Category',
      itemTitleRequired: 'Please enter the item name.',
      priceRequired: 'Please enter a valid price.',
      cityRequired: 'Please enter your city.',
      listBtn: 'Post Listing',
      descriptionLabel: 'Caption / Description',
      descriptionPlaceholder: 'Write a caption & product details...',
      cropPhotoBtn: 'Crop & Rotate',
      cropModalTitle: 'Crop & Rotate Photo',
      aspectFree: 'Free',
      aspectSquare: '1:1',
      aspectFourThree: '4:3',
      aspectSixteenNine: '16:9',
      rotateBtn: 'Rotate 90°',
      applyCropBtn: 'Apply Crop',
      hdToggleLabel: 'HD Quality',
      hdToggleHintOn: 'Uploads sharp, crystal-clear high-resolution photo',
      hdToggleHintOff: 'Uploads standard compressed photo',
      hdBadge: 'HD',
      publishBtn: 'Post to Marketplace',
      tapToZoomHint: 'Tap photo to view full-screen & zoom',
      sellerLabel: 'Seller',
      noDescription: 'No additional details provided by the seller.',
      viewDetailsAria: (title) => `View photo and details for ${title}`,
      zoomResetBtn: 'Reset',
      imageUnavailable: 'Product photo unavailable',
      addMorePhotosBtn: 'Add More Photos',
      photoLimitInfo: (count, max) => `${count}/${max} photos`,
      maxPhotosToast: (max) => `You can upload up to ${max} photos per item.`,
      photoRequired: 'Please select at least 1 product photo.',
      removePhotoAria: 'Remove photo',
      sellerProfilePhotoAria: (name) => `View ${name}'s profile photo`,
      categories: {
        all: 'All',
        electronics: 'Electronics',
        furniture: 'Furniture',
        vehicles: 'Vehicles',
        other: 'Other',
      },
    },
    groups: {
      sectionLabel: 'Community Groups',
      title: 'Community Groups',
      totalGroups: (count) => `${count} total groups`,
      joinedCount: (count) => `${count} joined`,
      newGroupBtn: 'New Group',
      allGroupsTab: 'All Groups',
      myGroupsTab: (count) => `My Groups (${count})`,
      noSearchGroups: (query) => `No groups found for "${query}".`,
      noJoinedGroups: "You haven't joined any groups yet.",
      membersCount: (count) => `${count} members`,
      joinedBtn: 'Joined',
      joinBtn: 'Join Group',
      modalAria: 'Create New Group',
      modalTitle: 'Create Community Group',
      nameLabel: 'Group Name',
      namePlaceholder: 'e.g., Mumbai Photography Club',
      categoryLabel: 'Category',
      descLabel: 'Description',
      descPlaceholder: 'Describe what this group is about...',
      nameRequired: 'Please enter a group name.',
      descRequired: 'Please write a short description.',
      createBtn: 'Create Group',
      categories: {
        community: 'Community',
        tech: 'Technology',
        travel: 'Travel',
        food: 'Food',
        books: 'Books',
        sports: 'Sports',
      },
    },
    friends: {
      sectionLabel: 'Suggested Friends',
      title: 'Friends',
      peopleCount: (count) => `${count} people`,
      addedCount: (count) => `${count} added`,
      allTab: 'Suggestions',
      myFriendsTab: (count) => `Following (${count})`,
      noSearchFriends: (query) => `No users found for "${query}".`,
      noAddedFriends: "You aren't following anyone yet.",
      viewSuggestions: 'Browse Suggestions',
      mutualFriends: (count) => `${count} mutual connections`,
      isFriendBtn: 'Following',
      addFriendBtn: 'Follow',
      addFriendAria: (name, added) => (added ? `Following ${name}` : `Follow ${name}`),
      discoverPeopleBtn: '+ Follow People',
      connectedSub: (count) => `${count} connected`,
    },
    followPeople: {
      sectionLabel: 'Follow People',
      title: 'Follow People',
      subtitle: 'People you have not followed yet',
      backBtn: 'Back',
      availableCount: (count) => `${count} unfollowed`,
      searchPlaceholder: 'Search by name or city...',
      followBtn: '+ Follow',
      followingBtn: 'Following',
      emptyTitle: "You're following everyone in suggestions!",
      emptySub: 'All people you connect with or follow appear in your Friends tab.',
      emptySearch: (query) => `No unfollowed users found matching "${query}".`,
      viewFriendsBtn: 'View Friends',
      resetSearchBtn: 'Clear Search',
    },
    chat: {
      sectionLabel: 'Chat',
      title: 'Chat',
      addFriendsBtn: 'Follow People',
      communityRoomLabel: 'Community Chat',
      communityRoomSub: 'All Members',
      directRoomSub: 'Direct Chat',
      emptyRoom: (roomLabel) => `No messages in ${roomLabel} yet.`,
      emptyRoomHint: 'Write a message below to start the conversation.',
      inputPlaceholder: 'Write a message...',
      inputAria: 'Write a message',
      sendBtn: 'Send',
      activeNow: 'Active now',
      seenStatus: 'Seen',
      deliveredStatus: 'Delivered',
      sentStatus: 'Sent',
      viewProfileAria: (name) => `Open ${name}'s profile`,
      backBtn: 'Back',
      friendsSectionTitle: 'Friends & Direct Messages',
      friendsSectionSub: (count) => `${count} ${count === 1 ? 'chat' : 'chats'}`,
      youPrefix: 'You: ',
      mediaAttachmentPreview: 'Sent an attachment',
      startChatPreview: 'Tap to start chatting',
      communityTopBanner: 'Welcome to Social India Community',
      communityWelcomeBanner:
        'Welcome to Social India Community Chat! Start a respectful conversation with members across India.',
      audioCallAria: (name) => `Audio call ${name}`,
      videoCallAria: (name) => `Video call ${name}`,
      callingUser: (name) => `Calling ${name}...`,
      audioCallLabel: 'Audio Call',
      videoCallLabel: 'Video Call',
      requestingMicPermission: 'Requesting microphone permission...',
      requestingCameraMicPermission: 'Requesting camera & microphone permissions...',
      permissionDeniedCall:
        'Microphone/Camera permission was denied. Please allow access in your device settings.',
      retryPermissionBtn: 'Allow Permission',
      muteBtn: 'Mute',
      unmuteBtn: 'Unmute',
      speakerBtn: 'Speaker',
      endCallBtn: 'End Call',
      moreOptionsAria: 'Chat options',
      viewProfileOption: 'View Profile',
      searchInChatOption: 'Search in Chat',
      searchChatPlaceholder: 'Search messages in this chat...',
      searchMatchesCount: (count) =>
        `${count} ${count === 1 ? 'match' : 'matches'} found`,
      noSearchMatches: 'No messages match your search.',
      closeSearchAria: 'Close chat search',
      muteNotificationsOption: 'Mute Notifications',
      unmuteNotificationsOption: 'Unmute Notifications',
      mutedStatusTag: 'Muted',
      mutedToast: (name) => `Muted notifications for ${name}.`,
      unmutedToast: (name) => `Unmuted notifications for ${name}.`,
      clearChatOption: 'Clear Chat',
      clearChatConfirmTitle: 'Clear Chat',
      clearChatConfirmSub: (name) =>
        `Clear all messages with ${name} at once, or tap Mark to select specific messages to delete.`,
      clearChatConfirmBtn: 'Clear Chat',
      markMessagesBtn: 'Mark',
      markModeHint: 'Long-press or tap messages to mark',
      markSelectedCount: (count) => `${count} Selected`,
      allMarkBtn: 'All Mark',
      unmarkAllBtn: 'Unmark All',
      deleteMarkedBtn: 'Delete',
      deleteSelectedCountBtn: (count) => `Delete Selected (${count})`,
      deletedMarkedToast: (count) =>
        `Deleted ${count} marked ${count === 1 ? 'message' : 'messages'}.`,
      chatClearedToast: (name) => `Cleared chat with ${name}.`,
      viewPhotoAria: (name) => `View ${name}'s profile photo`,
      profilePhotoTitle: 'Profile Photo',
      uploadPhotoBtn: 'Upload Photo',
      editPhotoBtn: 'Edit Photo',
      photoUpdatedToast: (name) => `Updated profile photo for ${name}.`,
      editNameAria: (name) => `Edit display name for ${name}`,
      editNameModalTitle: 'Edit Contact Name',
      editNameModalSub: 'Set a custom display name or nickname for this chat.',
      editNamePlaceholder: 'Enter display name...',
      saveNameBtn: 'Save',
      nameUpdatedToast: (name) => `Updated display name to ${name}.`,
      blockReportOption: 'Block User & Report',
      unblockUserOption: 'Unblock User',
      blockModalTitle: (name) => `Block & Report ${name}`,
      blockModalSub:
        'Blocking prevents messages in this conversation and submits a safety report to our moderation team.',
      blockReasonLabel: 'Select a reason for reporting',
      blockReasons: {
        spam: 'Spam or unwanted messages',
        harassment: 'Harassment or abusive behavior',
        fake: 'Fake profile or scam',
        other: 'Other safety concern',
      },
      blockConfirmBtn: 'Block & Report',
      blockedBanner: (name) => `You blocked ${name}.`,
      unblockBtn: 'Unblock',
      blockedToast: (name) => `${name} has been blocked & reported.`,
      unblockedToast: (name) => `${name} has been unblocked.`,
      mediaFilesOption: 'Media & Files',
      mediaFilesTitle: 'Shared Media & Files',
      mediaFilesHeaderAria: 'View shared media & files in this chat',
      photosTab: (count) => `Photos (${count})`,
      videosTab: (count) => `Videos (${count})`,
      filesTab: (count) => `Files (${count})`,
      noSharedPhotos: 'No photos shared in this chat yet.',
      noSharedVideos: 'No videos shared in this chat yet.',
      noSharedFiles: 'No files shared in this chat yet.',
      uploadMediaBtn: 'Share Photo, Video or File',
      attachMediaAria: 'Attach photo, video or file',
      downloadFileBtn: 'Open / Download',
      chatOnlyMediaHint: 'Only items uploaded or shared in this conversation',
      previewPhotoTitle: 'Preview Photo',
      previewVideoTitle: 'Preview Video',
      previewFileTitle: 'Preview File',
      captionPlaceholder: 'Add a caption (optional)...',
      sendShareBtn: 'Send / Share',
      sendingBtn: 'Sending...',
      cancelPreviewAria: 'Cancel media preview',
      attachMenuTitle: 'Share in Chat',
      attachCamera: 'Camera',
      attachGallery: 'Gallery',
      attachDocuments: 'Documents',
      attachContact: 'Contact',
      hdLabel: 'HD',
      hdOnLabel: 'HD quality enabled',
      hdOffLabel: 'Standard quality',
      editMediaBtn: 'Edit',
      previewContactTitle: 'Share Contact',
      selectContactTitle: 'Select Contact',
      searchContactsPlaceholder: 'Search friends by name or city...',
      noContactsFound: 'No matching contacts found.',
      contactCardLabel: 'Contact Card',
      viewContactProfileBtn: 'View Profile',
      messageContactBtn: 'Message',
      phoneContactsTitle: 'Phone Contacts',
      phoneContactsSubtitle: 'Tap any contact to share directly in chat',
      searchPhoneContactsPlaceholder: 'Search by name, phone number, or city...',
      syncPhoneContactsBtn: 'Sync / Import',
      addNumberManuallyBtn: 'Add Number',
      manualContactNamePlaceholder: 'Contact name (e.g. Rajesh Sharma)',
      manualContactPhonePlaceholder: 'Phone number (e.g. +91 98765 43210)',
      saveAndShareContactBtn: 'Save & Share in Chat',
      callContactBtn: 'Call',
      saveContactBtn: 'Save',
      savedContactBtn: 'Saved ✓',
      contactSavedToast: (name) => `Saved ${name} to contacts.`,
      contactsSyncedToast: (count) => `Imported ${count} phone ${count === 1 ? 'contact' : 'contacts'}.`,
      invalidPhoneError: 'Please enter a valid phone number (at least 6 digits).',
      deviceContactsBadge: 'Phone',
      savedContactsBadge: 'Saved',
      tapToShareHint: 'Share',
      attachMore: 'More',
      attachInvite: 'Invite',
      moreMenuTitle: 'Quick Extras',
      moreMenuSub: 'Share live location, quick poll, or quick stickers',
      shareLocationBtn: 'Share Live Location',
      shareLocationDesc: 'Pin your current city & GPS coordinates',
      createPollBtn: 'Quick Poll',
      createPollDesc: 'Ask a question with clickable vote options',
      quickStickersBtn: 'Quick Stickers',
      quickStickersDesc: 'One-tap Desi stickers & greetings',
      locationFetchingToast: 'Getting your live location...',
      locationFallbackLabel: 'Live Location (India)',
      locationCardBadge: 'Live Location',
      openMapBtn: 'Open in Maps',
      pollModalTitle: 'Create Quick Poll',
      pollQuestionPlaceholder: 'Ask your friends something...',
      pollOptionPlaceholder: (num) => `Option ${num}`,
      pollAddOptionBtn: 'Add Option',
      pollSendBtn: 'Send Poll',
      pollVoteHint: 'Tap an option to vote',
      pollTotalVotes: (count) => `${count} ${count === 1 ? 'vote' : 'votes'}`,
      pollQuestionError: 'Please enter a poll question and at least 2 options.',
      inviteTitle: 'Invite to Social India',
      inviteSub:
        'Bring friends & family to connect, chat, and share in 22+ Indian languages.',
      sendInviteCardBtn: 'Send Invite Card in Chat',
      shareExternalInviteBtn: 'Invite via WhatsApp / Share',
      inviteCardBadge: 'Social India Invite',
      inviteCardHeadline: 'Join me on Social India!',
      inviteCardCopyBtn: 'Copy Link',
      inviteLinkCopiedToast: 'Invite link copied! Share it anywhere.',
      inviteSentToast: 'Invite card sent in chat!',
      chatListSearchPlaceholder: 'Search chats, friends or messages...',
      noFriendThreadsFound: 'No matching chats or friends found.',
      voiceSearchAria: 'Voice search',
      voiceSearchListeningTitle: 'Listening... Speak to search',
      voiceSearchSub: 'Say a friend name, city, or message keyword',
      voiceSearchFallbackHint:
        'Tap a quick suggestion or type if microphone dictation is unavailable',
      voiceSearchManualPlaceholder: 'Or type what you want to search...',
      voiceSearchApplyBtn: 'Search',
      voiceSearchStopBtn: 'Stop',
      voiceSearchUnsupportedToast:
        'Voice dictation is unavailable in this browser — type or pick a suggestion.',
      voiceNoteHoldAria: 'Hold to record voice message',
      voiceNoteRecordingLabel: 'Recording',
      voiceNotePreviewLabel: 'Voice Message',
      voiceNotePlayAria: 'Play voice message',
      voiceNotePauseAria: 'Pause voice message',
      voiceNoteDeleteAria: 'Discard voice recording',
      voiceNotePermissionDeniedToast:
        'Microphone permission denied. Please allow mic access to record voice notes.',
      voiceNoteTooShortToast:
        'Hold the mic button slightly longer to record a voice note.',
      replyingToLabel: 'Replying to',
      cancelReplyAria: 'Cancel reply',
      replyYouLabel: 'You',
      replyMediaPhoto: '📷 Photo',
      replyMediaVideo: '🎬 Video',
      replyMediaVoice: '🎙️ Voice Message',
      replyMediaFile: '📄 Document',
      replyMediaSticker: '✨ Sticker',
      replyMediaGif: '🎞️ GIF',
      profileSheetSubtitle: 'Chat Profile Info & Preferences',
      chatThemeRowTitle: 'Chat Theme',
      chatThemeRowSub: 'Wallpaper & bubble colors for this chat',
      customPhotoThemeLabel: 'Custom Photo',
      recycleBinRowTitle: 'Recycle Bin',
      recycleBinCountLabel: (count) =>
        count === 0 ? 'Empty' : `${count} ${count === 1 ? 'item' : 'items'}`,
      themeModalTitle: 'Chat Theme',
      themeModalSub: (name) => `Applies only to your conversation with ${name}`,
      themePresetsTitle: 'Curated Themes',
      customWallpaperBtn: '+ Custom Photo Wallpaper',
      changeWallpaperBtn: 'Change Photo',
      removeWallpaperBtn: 'Remove Photo',
      wallpaperDimLabel: 'Wallpaper Dimness',
      themePreviewReceived: 'Hey! Love how clean this chat looks now.',
      themePreviewSent: 'Custom styled just for this conversation ✨',
      resetDefaultThemeBtn: 'Reset to Default',
      themeUpdatedToast: (name) => `Chat theme updated for ${name}.`,
      themeResetToast: 'Reset to default chat theme.',
      recycleBinModalTitle: 'Recycle Bin',
      recycleBinModalSub: (name) => `Deleted items from your chat with ${name}`,
      recycleTabChat: (count) => `Chat (${count})`,
      recycleTabPhoto: (count) => `Photo (${count})`,
      recycleTabVideo: (count) => `Video (${count})`,
      recycleEmptyChat: 'No deleted text messages or voice notes in this chat.',
      recycleEmptyPhoto: 'No deleted photos in this chat.',
      recycleEmptyVideo: 'No deleted videos in this chat.',
      restoreBtn: 'Restore',
      deleteForeverBtn: 'Delete Forever',
      emptyBinBtn: 'Empty Bin',
      restoredToast: 'Restored back to chat!',
      deletedForeverToast: 'Deleted permanently.',
      emptiedBinToast: 'Recycle bin emptied for this chat.',
      deletedAtPrefix: 'Deleted',
      editNameFieldLabel: 'Name / Nickname',
      aboutStatusFieldLabel: 'About / Status (Max 100 characters)',
      aboutStatusPlaceholder: 'Write a quote, shayari, proverb (मुहावरा), or status...',
      aboutQuickPresetsLabel: 'Add Quick Status',
      aboutQuickPresets: [
        'I am busy',
        'At work 💼',
        'Sleeping 😴',
        'Only urgent calls',
        'मुसाफ़िर हूँ यारों ✨',
        'Available to chat 💬',
      ],
      aboutClearBtn: 'Clear',
      aboutCardTitle: 'About / Status',
      aboutEmptyHint: 'Tap ✏️ to add a quote, shayari, or 100-char status',
      nameAndStatusUpdatedToast: (name) => `Updated name & status for ${name}.`,
    },
    profile: {
      sectionLabel: 'Profile',
      coverAlt: 'Profile Cover Photo',
      changeCover: 'Change Cover',
      changeAvatarAria: 'Change Profile Photo',
      bioPlaceholder: 'Write about yourself...',
      bioAria: 'Write your bio',
      editBioBtn: 'Edit Bio',
      friendsCountBtn: (count) => `Friends (${count})`,
      dashboardTitle: 'Professional Dashboard',
      privacyFriends: 'Friends Only',
      privacyPublic: 'Public Account',
      privacyOnlyMe: 'Only Me',
      totalPostsReels: 'Total Posts & Reels',
      totalViewsReach: 'Total Views & Reach',
      reactionsComments: 'Reactions & Comments',
      friendsJoinedGroups: 'Friends & Groups',
      postsTab: (count) => `Posts (${count})`,
      savedTab: (count) => `Saved (${count})`,
      alertsTab: (count) => `Alerts (${count})`,
      settingsTab: 'Settings',
      noMyPosts: "You haven't shared any posts yet.",
      writeFirstPost: 'Write Your First Post',
      noSavedPosts: 'No saved posts yet. Open any post menu and choose "Save Post".',
      notificationsTitle: 'Notifications',
      unreadCount: (count) => `${count} unread`,
      markAllRead: 'Mark All Read',
      privacySectionTitle: 'Account & Privacy',
      privacySectionPrompt: 'Choose who can see your new posts:',
      privacyPublicBtn: 'Public',
      privacyFriendsBtn: 'Friends Only',
      privacyOnlyMeBtn: 'Only Me',
      languageSectionTitle: 'App Language',
      languageSectionSub: 'Choose from 22+ Indian & global languages',
      languageSearchPlaceholder: 'Search languages (Hindi, Bhojpuri, Tamil, English)...',
      languageActiveBadge: 'Active',
      languagesCountLabel: (count) => `${count} languages available`,
      themeSectionTitle: 'Theme & Display',
      themeColorsTitle: '12 Glossy Theme Colors',
      themeColorsSub: 'Customize buttons, active navigation bar, and app accents',
      currentTheme: (isDark) => `Current theme: ${isDark ? 'Dark Mode' : 'Light Mode'}`,
      notifSectionTitle: 'Notification & Sound Settings',
      notifSectionSub: 'Alert modes, vibration, screen press tones & sound library',
      notifEnabled: 'Enabled',
      notifDisabled: 'Disabled',
      soundSettings: {
        modeHeading: 'Notification Mode',
        modes: {
          only_tone: 'Only Tone',
          only_vibrate: 'Only Vibrate',
          tone_and_vibrate: 'Tone with Vibrate',
          manual: 'Manual / Custom',
        },
        modeHints: {
          only_tone: 'Plays notification tone only with vibration off',
          only_vibrate: 'Triggers vibration alert only with sound muted',
          tone_and_vibrate: 'Plays notification tone and vibrates together',
          manual: 'Toggle individual alerts for Messages, Likes, Comments & Friends',
        },
        customHeading: 'Custom Alert Controls',
        customLabels: {
          messages: 'Messages',
          likes: 'Likes & Reactions',
          comments: 'Comments',
          friendRequests: 'Friend Requests',
          silentMute: 'Silent / Mute (Mute all sound & vibration)',
        },
        notifToneLabel: 'Notification Tone',
        notifToneSub: 'Select the sound played for incoming alerts & messages',
        chooseToneBtn: 'Choose Tone',
        testFeedbackBtn: 'Test Mode',
        screenPressTitle: 'Screen Press Tones',
        screenPressSub: 'Play a gentle touch sound when tapping buttons, tabs & likes',
        screenPressToneLabel: 'Screen Press Tone',
        toneModalNotifTitle: 'Select Notification Tone',
        toneModalPressTitle: 'Select Screen Press Tone',
        toneModalHint: 'Tap any tone below for an instant live preview, then tap Set Tone',
        setToneBtn: 'Save / Set Tone',
        volumeLabel: 'Sound Volume',
        volumeDownAria: 'Volume Down',
        volumeUpAria: 'Volume Up',
        vibrationNote:
          'Note: Ensure phone is not on Battery Saver or DND mode for vibration to work in browser.',
      },
      dataSectionTitle: 'Data & Storage',
      dataSectionPrompt: 'Reset feed, Reels, and Marketplace back to starter sample data:',
      confirmResetBtn: 'Confirm Reset',
      resetBtn: 'Reset Sample Feed',
      aboutSection: {
        title: 'About',
        editBtn: 'Edit',
        emptyHint: 'Edit your profile to add your qualification, college, profession, and hobbies.',
        locationLabel: 'Location',
        qualificationLabel: 'Qualification',
        collegeLabel: 'College / University',
        workLabel: 'Work / Profession',
        hobbiesLabel: 'Hobbies & Interests',
        bioLabel: 'Other Info',
      },
      locationPicker: {
        sectionTitle: 'Location & Interactive Map',
        sectionSub: 'Search a city, tap or drag the pin on the map, or detect via GPS',
        searchPlaceholder: 'Search city or area (e.g., Patna, Gaya, Delhi, Mumbai)...',
        searchBtn: 'Search',
        detectGpsBtn: 'Detect My Current Location',
        detectingGps: 'Detecting location...',
        saveLocationBtn: 'Save Location',
        savedLocationToast: 'Live location updated across your profile and settings!',
        currentLocationLabel: 'Current saved location',
        quickCitiesLabel: 'Quick Indian cities:',
        dragPinHint: 'Tap anywhere on the map or drag the pin to fine-tune your location',
        gpsErrorPermission: 'GPS permission denied. Please allow location access or search a city below.',
        gpsErrorUnavailable: 'GPS is unavailable on this device. Search a city or tap the map instead.',
        noResultsFound: 'No matching location found. Try another city or area name.',
        coordinatesLabel: 'Coordinates',
        selectedAddressLabel: 'Selected Location / City',
      },
      lockProfile: {
        lockBtn: 'Lock Profile',
        unlockBtn: 'Unlock Profile',
        lockedBannerTitle: 'You locked your profile',
        lockedBannerSub:
          'Phone and email are hidden from public view. Only your friends can view your posts, stories, or zoom into your profile photo.',
        unlockedHint: 'Lock your profile for extra privacy and control.',
        previewPublicBtn: 'Preview Public View',
        exitPreviewBtn: 'Exit Public Preview',
        publicPreviewNotice: 'This is how non-friends see your locked profile.',
        contactHiddenLabel: 'Contact details hidden',
        avatarZoomLocked: 'Profile photo zoom is restricted to friends while your profile is locked.',
        postsRestrictedBanner:
          'This profile is locked — only added friends can view posts shared here.',
        storiesRestrictedNote: 'Profile Locked: Your stories are restricted to friends only.',
        lockedStatusTag: 'Locked',
        unlockedStatusTag: 'Unlocked',
        toggleTitle: 'Profile Lock',
        toggleSub: 'Protect your photos, posts, and contact details from non-friends',
      },
      personalDetails: {
        sectionTitle: 'Personal Details',
        sectionSub: 'Update your location, qualification, college, work, hobbies & bio',
        editProfileBtn: 'Edit Profile',
        modalTitle: 'Edit Personal Details',
        fullNameLabel: 'Full Name',
        fullNamePlaceholder: 'Enter your full name',
        usernameLabel: 'Username',
        usernamePlaceholder: 'e.g., faiyazul.ali',
        emailLabel: 'Email Address',
        emailPlaceholder: 'name@example.com',
        phoneLabel: 'Mobile Number',
        phonePlaceholder: '+91 98765 43210',
        dobLabel: 'Date of Birth',
        genderLabel: 'Gender',
        genderOptions: {
          male: 'Male',
          female: 'Female',
          other: 'Other',
          prefer_not_to_say: 'Prefer not to say',
        },
        cityLabel: 'Location / City',
        cityPlaceholder: 'e.g., Patna, Bihar',
        qualificationLabel: 'Qualification',
        qualificationPlaceholder: 'e.g., Graduate, Post Graduate, B.Tech, 12th',
        collegeLabel: 'College / University',
        collegePlaceholder: 'e.g., Patna University, NIT Patna',
        workTitleLabel: 'Work / Job Title',
        workTitlePlaceholder: 'e.g., Software Engineer, Creator, Student',
        workCompanyLabel: 'Company / Business',
        workCompanyPlaceholder: 'e.g., Social India, Self-Employed',
        hobbiesLabel: 'Hobbies & Interests',
        hobbiesPlaceholder: 'Add a custom hobby (e.g., Chess)...',
        addHobbyBtn: 'Add',
        bioLabel: 'Other Info / Bio',
        nameRequired: 'Please enter your full name.',
        usernameRequired: 'Please enter a valid username.',
        saveChangesBtn: 'Save Details',
        savedToast: 'Personal details saved successfully.',
        notSet: 'Not set',
      },
      privacySecurity: {
        sectionTitle: 'Privacy & Security Center',
        sectionSub: 'Manage your password, two-factor authentication, post audience, and active sessions',
        futurePostsLabel: 'Who Can See Your Future Posts',
        changePasswordTitle: 'Change Password',
        changePasswordSub: 'Use a strong password to protect your account',
        starterHint: 'Default starter password: 123456',
        oldPasswordLabel: 'Old Password',
        newPasswordLabel: 'New Password',
        confirmPasswordLabel: 'Confirm New Password',
        passwordOldError: 'Old password does not match.',
        passwordLengthError: 'New password must be at least 6 characters.',
        passwordMismatchError: 'New password and confirm password do not match.',
        updatePasswordBtn: 'Update Password',
        passwordUpdatedToast: 'Password updated successfully.',
        twoFactorTitle: 'Two-Factor Authentication (2FA)',
        twoFactorSub: 'Add an extra layer of security with a 6-digit login code',
        twoFactorEnabledBadge: 'Active',
        twoFactorDisabledBadge: 'Off',
        twoFactorSetupPrompt: 'Enter the 6-digit verification code below to enable 2FA:',
        twoFactorCodeLabel: 'Security Code',
        twoFactorCodePlaceholder: 'Enter 6-digit code',
        twoFactorDemoCodeNote: (code) => `Verification code: ${code}`,
        twoFactorCodeError: 'Please enter the exact 6-digit verification code.',
        twoFactorVerifyBtn: 'Verify & Enable',
        twoFactorEnabledToast: 'Two-Factor Authentication is now active.',
        twoFactorDisabledToast: 'Two-Factor Authentication turned off.',
        sessionsTitle: 'Login Activity & Active Sessions',
        sessionsSub: 'Review where you are currently logged in',
        androidDevice: 'Android Mobile',
        iosDevice: 'iPhone / iPad',
        desktopDevice: 'Web Browser',
        activeNow: 'Active Now',
        recentSession: (time) => `Active ${time} ago`,
        logoutAllBtn: 'Log Out of All Devices',
        logoutAllConfirmTitle: 'Log out from all active devices and sessions?',
        logoutAllConfirmBtn: 'Confirm Log Out All',
        sessionsClearedToast: 'Signed out of all other active devices.',
      },
    },
    notifications: {
      sectionLabel: 'Notifications',
      title: 'Notifications',
      totalCount: (count) => `${count} total alerts`,
      unreadCount: (count) => `${count} unread`,
      markAllRead: 'Mark All Read',
      empty: 'No new notifications right now.',
      newBadge: 'New',
      sendWishBtn: 'Send Wish',
      wishSentBtn: 'Wished ✓',
      wishSentToast: (name) => `Birthday wish sent to ${name}!`,
      birthdayWishMessage: (name) =>
        `🎂 Happy Birthday, ${name}! Wishing you a wonderful year ahead! 🎉`,
      contentUnavailableToast: 'That content is no longer available — showing Home feed.',
      postDetailModalTitle: 'Post Details & Comments',
      acceptBtn: 'Accept',
      declineBtn: 'Decline',
      acceptedLabel: 'Accepted ✓',
      declinedLabel: 'Declined',
      typeLabels: {
        post: 'Post Update',
        reel: 'Reel / Video',
        story: 'Story',
        follow: 'New Follower',
        like: 'Post Like',
        comment: 'Comment',
        reaction: 'Reaction',
        follower: 'New Follower',
        friend_request: 'Friend Request',
        friend_accept: 'Request Accepted',
        friend_decline: 'Request Update',
        birthday: 'Birthday',
        system: 'Alert',
      },
    },
    userProfile: {
      backToFeed: 'Back to Feed',
      backToChat: 'Back to Chat',
      followingStatus: 'Following',
      notFollowingStatus: 'Not following',
      viewProfileAria: (name) => `View ${name}'s profile`,
      addFriendBtn: 'Add Friend',
      followBackBtn: 'Follow Back',
      requestSentBtn: 'Request Sent',
      friendsAddedBtn: 'Friends',
      messageBtn: 'Message',
      editOwnProfileBtn: 'Edit Profile',
      postsTab: (count) => `Posts (${count})`,
      photosTab: (count) => `Photos (${count})`,
      videosTab: (count) => `Videos (${count})`,
      friendsTab: (count) => `Friends (${count})`,
      noPosts: (name) => `${name} hasn't shared any posts yet.`,
      noPhotos: (name) => `No photos uploaded by ${name} yet.`,
      noVideos: (name) => `No videos uploaded by ${name} yet.`,
      noFriends: 'No friends listed yet.',
      mutualFriends: (count) => `${count} mutual friends`,
      coverAlt: (name) => `${name}'s cover photo`,
    },
    emojiGifPicker: {
      triggerAria: 'Open 3D Emoji, 3D GIF & Stickers Studio',
      studioTitle: '3D Emoji & Sticker Studio',
      emojisTab: '3D Emojis',
      gifsTab: '3D GIFs',
      stickersTab: 'Stickers',
      insertMode: 'Insert in text',
      stickerMode: 'Send 3D Sticker',
      searchEmojisPlaceholder: 'Search...',
      noEmojisFound: 'No matching 3D emojis found.',
      searchGifsPlaceholder: 'Search GIFs...',
      noGifsFound: 'No matching 3D GIFs found.',
      searchStickersPlaceholder: 'Search stickers...',
      noStickersFound: 'No matching stickers found.',
      removeAttachment: 'Remove attachment',
      emojiCategories: {
        all: 'All',
        smileys_love: 'Smileys',
        reactions_hands: 'Hands',
        desi_festival: 'Desi',
        animals_nature: 'Nature',
        food_party: 'Food',
      },
      gifCategories: {
        all: 'All',
        funny: 'Funny',
        love: 'Love',
        desi: 'Desi',
        hype: 'Hype',
        moods: 'Moods',
      },
      stickerCategories: {
        all: 'All',
        desi: 'Desi',
        greetings: 'Wishes',
        emotions: 'Moods',
        celebration: 'Party',
      },
    },
    shareSheet: {
      title: 'Share Post',
      videoTitle: 'Share Video',
      marketTitle: 'Share Listing',
      marketBadge: 'Marketplace',
      sendToFriendsHeading: 'Send to Social India Friends',
      moreFriends: 'More',
      allFriendsTitle: 'Select Friends',
      backBtn: 'Back',
      searchFriendsPlaceholder: 'Search friends by name or city...',
      noFriendsFound: 'No matching friends found.',
      friendBadge: 'Friend',
      selectedCount: (count) => `${count} selected`,
      optionalMessagePlaceholder: 'Add an optional message...',
      sendBtn: 'Send',
      sendToCountBtn: (count) => `Send (${count})`,
      shareAppsHeading: 'Share via Apps & Copy',
      whatsapp: 'WhatsApp',
      facebook: 'Facebook',
      instagram: 'Instagram',
      copyLink: 'Copy Link',
      copied: 'Copied',
      moreApps: 'More Apps',
      sentSuccessToast: (count) =>
        count === 1
          ? 'Sent successfully!'
          : `Sent successfully to ${count} friends!`,
      linkCopiedToast: 'Link & caption copied! Ready to paste.',
      appOpenedToast: (appName) => `Caption & link copied — opening ${appName}...`,
      instagramCopiedToast: 'Caption & link copied! Paste in Instagram.',
      shareFallbackToast: 'Share text & link copied! Ready to paste.',
      videoFallbackCaption: 'Check out this video',
      postFallbackCaption: 'Check out this post',
      videoBadge: 'Video',
      photoBadge: 'Photo',
    },
};

export const translations: Record<AppLanguage, TranslationDictionary> =
  buildAllLanguageTranslations(baseHiDictionary, baseEnDictionary);

